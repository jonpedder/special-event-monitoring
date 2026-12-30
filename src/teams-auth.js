import { authenticateTeamsOAuth, restoreTeamsOAuthSession, storeTeamsRefreshSession, teamsOAuth } from "./teams-oauth.js?v=20261223-2";

export async function initializeTeams() {
  if (window.self === window.top) return false;
  if (!globalThis.microsoftTeams?.app) throw new Error("Microsoft Teams could not be loaded.");
  try {
    await microsoftTeams.app.initialize();
    return true;
  } catch {
    throw new Error("Unable to initialize the embedded Teams application.");
  }
}

async function getArcGISUsername(credential, fetcher) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetcher(`${teamsOAuth.portalUrl}/sharing/rest/community/self`, {
      method: "POST",
      headers: { Authorization: `Bearer ${credential.token}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "f=json",
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal
    });
    if ([401, 498, 499].includes(response.status)) return null;
    if (!response.ok) throw new Error("ArcGIS credential verification failed.");
    const user = await response.json();
    if ([498, 499].includes(user.error?.code)) return null;
    if (user.error || typeof user.username !== "string" || !user.username) {
      throw new Error("ArcGIS credential verification failed.");
    }
    return user.username;
  } finally {
    clearTimeout(timer);
  }
}

export async function restoreTeamsCredential(identityManager, state, fetcher = globalThis.fetch) {
  identityManager.initialize(state);
  const credential = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
  if (!credential?.token || !Number.isFinite(credential.expires) || credential.expires <= Date.now() + 30000) {
    return null;
  }

  const username = await getArcGISUsername(credential, fetcher);
  if (!username ||
      identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`) !== credential ||
      !Number.isFinite(credential.expires) || credential.expires <= Date.now()) {
    return null;
  }
  credential.userId = username;
  return credential;
}

export async function signInToTeams(identityManager, { refreshStorage } = {}) {
  const result = await authenticateTeamsOAuth({
    teams: microsoftTeams,
    storage: window.localStorage,
    crypto: window.crypto,
    fetcher: window.fetch.bind(window),
    origin: window.location.origin
  });
  const credential = await registerVerifiedCredential(identityManager, result, window.fetch.bind(window));
  if (refreshStorage && !storeTeamsRefreshSession(refreshStorage, result)) {
    credential.destroy();
    throw new Error("ArcGIS did not provide a usable refresh credential.");
  }
  return credential;
}

export async function renewTeamsCredential(identityManager, storage, fetcher = globalThis.fetch, isCurrent = () => true) {
  const userId = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`)?.userId;
  const result = await restoreTeamsOAuthSession({ storage, fetcher });
  if (!result || !isCurrent()) return null;
  if (!userId) return registerVerifiedCredential(identityManager, result, fetcher);
  const credential = registerCredential(identityManager, result);
  credential.userId = userId;
  return credential;
}

function registerCredential(identityManager, result) {
  if (result.portalUrl !== teamsOAuth.portalUrl || result.clientId !== teamsOAuth.clientId ||
      typeof result.accessToken !== "string" || !result.accessToken ||
      !Number.isFinite(result.expiresAt) || result.expiresAt <= Date.now() + 30000) {
    throw new Error("The ArcGIS credential was invalid.");
  }
  identityManager.registerToken({
    server: `${teamsOAuth.portalUrl}/sharing/rest`,
    token: result.accessToken,
    expires: result.expiresAt,
    ssl: true
  });
  const credential = identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`);
  if (!credential || credential.token !== result.accessToken) {
    throw new Error("ArcGIS credential registration failed.");
  }
  return credential;
}

async function registerVerifiedCredential(identityManager, result, fetcher) {
  const credential = registerCredential(identityManager, result);
  try {
    const username = await getArcGISUsername(credential, fetcher);
    if (!username ||
        identityManager.findCredential(`${teamsOAuth.portalUrl}/sharing`) !== credential ||
        !Number.isFinite(credential.expires) || credential.expires <= Date.now()) {
      throw new Error("ArcGIS credential verification failed.");
    }
    credential.userId = username;
    return credential;
  } catch {
    credential.destroy();
    throw new Error("ArcGIS credential could not be verified.");
  }
}
