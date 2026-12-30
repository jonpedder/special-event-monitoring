import { initializeTeams, renewTeamsCredential, restoreTeamsCredential, signInToTeams } from './teams-auth.js?v=20261223-2';
import { hasTeamsRefreshSession, revokeTeamsOAuthSession, teamsOAuth } from './teams-oauth.js?v=20261223-2';
import { createHostMessageHandler } from './teams-host-bridge.js?v=20261223-2';

const identityStorageKey = 'special-event-monitoring-identity-v1';
const renewalLead = 5 * 60 * 1000;
const renewalRetryDelay = 60 * 1000;

export function startupMark(step) {
  console.info(`[Special Event Ops host startup] ${step} at ${Math.round(performance.now())} ms`);
}

export function startTeamsHost(identityManager) {
  const gate = document.getElementById('gate');
  const frame = document.getElementById('app');
  const button = document.getElementById('signIn');
  const error = document.getElementById('error');
  const base = new URL('../', import.meta.url);
  const paths = ['index.html','settings.html'].map(name => new URL(name, base).pathname);
  let expiryTimer;
  let suspensionWarning = '';
  let sessionGeneration = 0;
  let renewal = null;

  const currentCredential = () => identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
  const fetcher = window.fetch.bind(window);
  const showSignIn = () => { gate.dataset.state = 'signed-out'; };

  function hasSavedSession() {
    try {
      return window.localStorage.getItem(identityStorageKey) !== null || hasTeamsRefreshSession(window.localStorage);
    } catch {
      return false;
    }
  }

  // Shows a restoring message instead of a disabled Sign in button while a saved session is checked.
  gate.dataset.state = hasSavedSession() ? 'restoring' : 'signed-out';

  function readStoredIdentity() {
    const serialized = window.localStorage.getItem(identityStorageKey);
    if (serialized === null) return null;
    let state;
    try {
      state = JSON.parse(serialized);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      window.localStorage.removeItem(identityStorageKey);
      return null;
    }
    if (!state || typeof state !== 'object' || Array.isArray(state)) {
      window.localStorage.removeItem(identityStorageKey);
      return null;
    }
    return state;
  }

  function saveIdentity() {
    const serialized = JSON.stringify(identityManager.toJSON());
    if (!serialized) throw new Error('ArcGIS credential state could not be serialized.');
    window.localStorage.setItem(identityStorageKey, serialized);
  }

  function registerSuspensionHandlers() {
    const lifecycle = microsoftTeams.app.lifecycle;
    if (typeof lifecycle?.registerBeforeSuspendOrTerminateHandler !== 'function' ||
        typeof lifecycle?.registerOnResumeHandler !== 'function') {
      suspensionWarning = 'This Teams client may require sign-in again after switching tabs.';
      error.textContent = suspensionWarning;
      return;
    }
    try {
      lifecycle.registerBeforeSuspendOrTerminateHandler(() => {});
      lifecycle.registerOnResumeHandler(() => {
        registerSuspensionHandlers();
        microsoftTeams.app.notifySuccess();
        checkSessionOnReturn();
      });
      suspensionWarning = '';
    } catch {
      suspensionWarning = 'Teams could not enable app suspension; switching tabs may require sign-in again.';
      error.textContent = suspensionWarning;
    }
  }

  function signOut(reason) {
    sessionGeneration += 1;
    clearTimeout(expiryTimer);
    frame.hidden = true;
    frame.removeAttribute('src');
    identityManager.destroyCredentials();
    let storageError = false;
    try {
      window.localStorage.removeItem(identityStorageKey);
    } catch {
      storageError = true;
    }
    error.textContent = storageError
      ? 'Signed out in this tab, but the saved ArcGIS session could not be cleared from browser storage.'
      : reason === 'expired' ? 'Your session expired. Please sign in again.' : '';
    showSignIn();
    gate.hidden = false;
    button.disabled = false;
    if (reason === 'expired') return;
    revokeTeamsOAuthSession({ storage: window.localStorage, fetcher }).catch(() => {
      error.textContent = 'You are signed out of this tab, but ArcGIS token revocation could not be confirmed.';
    });
  }

  function canRenew() {
    try {
      return hasTeamsRefreshSession(window.localStorage);
    } catch {
      return false;
    }
  }

  function hasUsableCredential(credential) {
    return Boolean(credential?.token) && Number.isFinite(credential.expires) && credential.expires > Date.now() + 30000;
  }

  // Shares one refresh request between the renewal timer, resume checks and Operations credential requests.
  function renewSession() {
    if (!renewal) {
      const generation = sessionGeneration;
      renewal = renewTeamsCredential(identityManager, window.localStorage, fetcher, () => generation === sessionGeneration)
        .then(credential => {
          if (!credential || generation !== sessionGeneration) return null;
          saveIdentity();
          return credential;
        })
        .finally(() => { renewal = null; });
    }
    return renewal;
  }

  // Browsers can delay or freeze timers in background tabs, so an expired token is renewed before signing out.
  async function recoverExpiredSession() {
    const generation = sessionGeneration;
    let credential;
    try {
      credential = await renewSession();
    } catch (failure) {
      // ArcGIS could not be reached; keep the refresh token and try again shortly.
      if (generation === sessionGeneration) {
        clearTimeout(expiryTimer);
        expiryTimer = setTimeout(() => scheduleSession(), renewalRetryDelay);
      }
      throw failure;
    }
    if (generation !== sessionGeneration) return null;
    if (credential) return scheduleSession() ? credential : null;
    signOut('expired');
    return null;
  }

  function getSessionCredential() {
    const credential = currentCredential();
    if (hasUsableCredential(credential)) return credential;
    return canRenew() ? recoverExpiredSession() : null;
  }

  function scheduleSession(retryDelay = 0) {
    clearTimeout(expiryTimer);
    const credential = currentCredential();
    const remaining = (credential?.expires ?? 0) - Date.now() - 30000;
    if (!credential || !(remaining > 0)) {
      if (canRenew()) {
        recoverExpiredSession().catch(() => {});
        return true;
      }
      signOut('expired');
      return false;
    }
    const renewIn = canRenew() ? Math.max(retryDelay, remaining + 30000 - renewalLead) : Infinity;
    if (renewIn >= remaining) {
      expiryTimer = setTimeout(() => scheduleSession(), Math.min(remaining, 2147483647));
      return true;
    }
    const generation = sessionGeneration;
    expiryTimer = setTimeout(async () => {
      let renewed;
      try {
        renewed = await renewSession();
      } catch {
        if (generation === sessionGeneration) scheduleSession(renewalRetryDelay);
        return;
      }
      if (generation === sessionGeneration) scheduleSession(renewed ? 0 : Infinity);
    }, Math.min(renewIn, 2147483647));
    return true;
  }

  function checkSessionOnReturn() {
    if (!frame.hidden && frame.getAttribute('src')) scheduleSession();
  }

  function openApp() {
    if (!scheduleSession()) return;
    const url = new URL('index.html', base);
    url.searchParams.set('arcgis-auth-origin', location.origin);
    url.searchParams.set('arcgis-auth-portal', `${teamsOAuth.portalUrl}/sharing/rest`);
    frame.src = url.href;
    startupMark('Operations Map iframe requested');
    gate.hidden = true;
    frame.hidden = false;
  }

  frame.addEventListener('load', () => {
    if (frame.getAttribute('src')) startupMark('Operations Map iframe loaded');
  });

  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = suspensionWarning;
    try {
      const credential = await signInToTeams(identityManager, { refreshStorage: window.localStorage });
      saveIdentity();
      openApp(credential);
    } catch {
      identityManager.destroyCredentials();
      error.textContent = [suspensionWarning, 'Sign-in failed or the browser could not save the session. Please try again.'].filter(Boolean).join(' ');
    } finally {
      button.disabled = false;
    }
  });

  initializeTeams().then(async isTeams => {
    startupMark('Teams initialized');
    if (!isTeams) throw new Error('Open this app in Microsoft Teams.');
    registerSuspensionHandlers();
    window.addEventListener('message', createHostMessageHandler({
      frame, origin: location.origin, allowedPaths: paths,
      getCredential: getSessionCredential,
      getSessionId: () => sessionGeneration,
      signOut
    }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkSessionOnReturn();
    });
    try {
      const state = readStoredIdentity();
      let credential = null;
      if (state) {
        credential = await restoreTeamsCredential(identityManager, state, fetcher);
        startupMark('saved credential verified');
        if (!credential) {
          identityManager.destroyCredentials();
          window.localStorage.removeItem(identityStorageKey);
        }
      }
      if (!credential && canRenew()) {
        credential = await renewTeamsCredential(identityManager, window.localStorage, fetcher);
        startupMark('credential renewed');
        if (credential) saveIdentity();
      }
      if (credential) openApp(credential);
      else showSignIn();
    } catch {
      showSignIn();
      error.textContent = 'The saved ArcGIS session could not be verified. Sign in again or retry.';
    }
    button.disabled = false;
  }).catch(() => {
    showSignIn();
    error.textContent = 'Unable to initialize the Teams application. Open it in Teams and try again.';
  });
}
