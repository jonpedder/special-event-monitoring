export const teamsOAuth = Object.freeze({
  portalUrl: "https://publicsafety.maps.arcgis.com",
  clientId: "2eURPxapfMdaZiS7",
  redirectUri: "https://jonpedder.github.io/special-event-monitoring/teams-oauth-callback.html"
});

const attemptPrefix = "special-event-monitoring-oauth-v1-";
const attemptLifetime = 5 * 60 * 1000;
const previousTeamsAuthKey = "special-event-monitoring-previous-auth-v1";
const refreshSessionKey = "special-event-monitoring-arcgis-refresh-v1";
// The refresh token is kept in browser storage, so ask ArcGIS for 12 hours instead of the 2-week default.
export const refreshLifetimeMinutes = 720;

export function createTeamsSessionRecovery({ storage, checkCredential, authenticate }) {
  let pending = false;
  const hasPrevious = () => storage.getItem(previousTeamsAuthKey) === "1";
  return {
    hasPrevious,
    remember: () => storage.setItem(previousTeamsAuthKey, "1"),
    clear: () => storage.removeItem(previousTeamsAuthKey),
    async retry() {
      if (pending) throw new Error("Teams session recovery is already in progress.");
      if (!hasPrevious()) throw new Error("No previous Teams session is available to retry.");
      pending = true;
      try {
        if (await checkCredential()) return "existing";
        if (!await authenticate()) throw new Error("Teams session recovery did not complete.");
        return "reauthenticated";
      } finally {
        pending = false;
      }
    }
  };
}

function readRefreshSession(storage, allowExpired = false) {
  const raw = storage.getItem(refreshSessionKey);
  if (!raw) return null;

  let session;
  try {
    session = JSON.parse(raw);
  } catch {
    storage.removeItem(refreshSessionKey);
    throw new Error("Saved ArcGIS session data is invalid. Sign in again.");
  }

  if (
    session?.version !== 1 ||
    session.portalUrl !== teamsOAuth.portalUrl ||
    session.clientId !== teamsOAuth.clientId ||
    typeof session.refreshToken !== "string" ||
    !session.refreshToken ||
    !Number.isFinite(session.expiresAt)
  ) {
    storage.removeItem(refreshSessionKey);
    return null;
  }

  if (!allowExpired && session.expiresAt <= Date.now() + 30000) {
    storage.removeItem(refreshSessionKey);
    return null;
  }

  return session;
}

export function storeTeamsRefreshSession(storage, credential) {
  if (
    credential?.portalUrl !== teamsOAuth.portalUrl ||
    credential?.clientId !== teamsOAuth.clientId ||
    typeof credential?.refreshToken !== "string" ||
    !credential.refreshToken ||
    !Number.isFinite(credential.refreshExpiresAt) ||
    credential.refreshExpiresAt <= Date.now() + 30000
  ) {
    storage.removeItem(refreshSessionKey);
    return false;
  }

  storage.setItem(refreshSessionKey, JSON.stringify({
    version: 1,
    portalUrl: teamsOAuth.portalUrl,
    clientId: teamsOAuth.clientId,
    refreshToken: credential.refreshToken,
    expiresAt: Math.min(credential.refreshExpiresAt, Date.now() + refreshLifetimeMinutes * 60000)
  }));
  return true;
}

export function hasTeamsRefreshSession(storage) {
  try {
    return readRefreshSession(storage) !== null;
  } catch {
    return false;
  }
}

export function clearTeamsRefreshSession(storage) {
  storage.removeItem(refreshSessionKey);
}

export async function restoreTeamsOAuthSession({ storage, fetcher }) {
  const session = readRefreshSession(storage);
  if (!session) return null;

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: teamsOAuth.clientId,
    refresh_token: session.refreshToken,
    f: "json"
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetcher(`${teamsOAuth.portalUrl}/sharing/rest/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    if (response.status === 400 || response.status === 401) {
      clearTeamsRefreshSession(storage);
      return null;
    }
    throw new Error("ArcGIS session restoration request failed.");
  }

  const payload = await response.json();
  if (payload?.error) {
    if (payload.error.code === 400 || payload.error.code === 498 || payload.error.error === "invalid_grant") {
      clearTeamsRefreshSession(storage);
      return null;
    }
    throw new Error("ArcGIS session restoration failed.");
  }

  const lifetime = Number(payload?.expires_in);
  const expiresAt = Date.now() + lifetime * 1000;
  if (
    typeof payload?.access_token !== "string" ||
    !payload.access_token ||
    !Number.isFinite(lifetime) ||
    lifetime <= 30 ||
    !Number.isFinite(expiresAt)
  ) {
    throw new Error("ArcGIS session restoration returned an invalid credential.");
  }

  if (typeof payload.refresh_token === "string" && payload.refresh_token) {
    const refreshLifetime = Number(payload.refresh_token_expires_in);
    const refreshExpiresAt = Date.now() + refreshLifetime * 1000;
    if (!Number.isFinite(refreshLifetime) || refreshLifetime <= 30 || !Number.isFinite(refreshExpiresAt)) {
      throw new Error("ArcGIS returned an invalid refresh credential.");
    }
    if (!storeTeamsRefreshSession(storage, {
      portalUrl: teamsOAuth.portalUrl,
      clientId: teamsOAuth.clientId,
      refreshToken: payload.refresh_token,
      refreshExpiresAt
    })) {
      throw new Error("ArcGIS refresh credential could not be saved.");
    }
  }

  return {
    type: "ARCGIS_OAUTH_CREDENTIAL",
    version: 1,
    portalUrl: teamsOAuth.portalUrl,
    clientId: teamsOAuth.clientId,
    accessToken: payload.access_token,
    expiresAt
  };
}

export async function revokeTeamsOAuthSession({ storage, fetcher }) {
  const session = readRefreshSession(storage, true);
  clearTeamsRefreshSession(storage);
  if (!session) return;

  const body = new URLSearchParams({
    client_id: teamsOAuth.clientId,
    auth_token: session.refreshToken,
    token_type_hint: "refresh_token",
    f: "json"
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetcher(`${teamsOAuth.portalUrl}/sharing/rest/oauth2/revokeToken`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw new Error("ArcGIS refresh-token revocation request failed.");
  const payload = await response.json();
  if (payload?.success !== true) throw new Error("ArcGIS refresh-token revocation was not confirmed.");
}

function randomBase64Url(crypto) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function validateAttempt(state, attempt) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state || "")) throw new Error("Invalid OAuth state.");
  const age = Date.now() - attempt?.createdAt;
  if (
    attempt?.state !== state ||
    !/^[A-Za-z0-9_-]{43}$/.test(attempt?.challenge || "") ||
    !Number.isSafeInteger(attempt?.createdAt) || !Number.isFinite(age) || age < 0 || age > attemptLifetime
  ) throw new Error("OAuth attempt is missing or expired.");
}

function readAttempt(storage, state) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(state || "")) throw new Error("Invalid OAuth state.");
  const attempt = JSON.parse(storage.getItem(`${attemptPrefix}${state}`));
  validateAttempt(state, attempt);
  return attempt;
}

export function prepareTeamsOAuthPopup(storage, hash) {
  const match = /^#([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})\.([0-9]{1,16})$/.exec(hash);
  if (!match) throw new Error("Invalid Teams OAuth popup handoff.");
  const [, state, challenge, createdAt] = match;
  const attempt = { state, challenge, createdAt: Number(createdAt) };
  validateAttempt(state, attempt);
  storage.setItem(`${attemptPrefix}${state}`, JSON.stringify(attempt));
  return state;
}

export function getTeamsAuthorizeUrl(storage, state) {
  const attempt = readAttempt(storage, state);
  const url = new URL(`${teamsOAuth.portalUrl}/sharing/rest/oauth2/authorize`);
  const params = {
    client_id: teamsOAuth.clientId,
    response_type: "code",
    redirect_uri: teamsOAuth.redirectUri,
    code_challenge: attempt.challenge,
    code_challenge_method: "S256",
    expiration: String(refreshLifetimeMinutes),
    state
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.href;
}

export function consumeTeamsOAuthResult(storage, query) {
  const params = new URLSearchParams(query);
  const states = params.getAll("state");
  if (states.length !== 1) throw new Error("Invalid OAuth state.");
  const state = states[0];
  if (!/^[A-Za-z0-9_-]{43}$/.test(state)) throw new Error("Invalid OAuth state.");
  try {
    readAttempt(storage, state);
    const codes = params.getAll("code");
    if (params.has("error") || codes.length !== 1 || !codes[0] || codes[0].length > 4096) {
      throw new Error("ArcGIS authorization was denied or returned an invalid response.");
    }
    return JSON.stringify({ type: "ARCGIS_OAUTH_CODE", version: 1, state, code: codes[0] });
  } finally {
    storage.removeItem(`${attemptPrefix}${state}`);
  }
}

export async function authenticateTeamsOAuth({ teams, storage, crypto, fetcher, origin }) {
  if (origin !== new URL(teamsOAuth.redirectUri).origin) throw new Error("Teams OAuth requires the configured application origin.");
  const verifier = randomBase64Url(crypto);
  const state = randomBase64Url(crypto);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const key = `${attemptPrefix}${state}`;
  const startUrl = new URL("../teams-oauth-start.html", import.meta.url);
  const createdAt = Date.now();
  startUrl.searchParams.set("v", "20261219-5");
  startUrl.hash = `${state}.${challenge}.${createdAt}`;
  let timer;

  try {
    storage.setItem(key, JSON.stringify({ state, challenge, createdAt }));
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error("Teams OAuth timed out.")), attemptLifetime);
    });
    const result = await Promise.race([
      teams.authentication.authenticate({ url: startUrl.href, width: 600, height: 535 }),
      timeout
    ]);
    clearTimeout(timer);
    let response;
    try {
      response = JSON.parse(result);
    } catch {
      throw new Error("Invalid Teams OAuth response.");
    }
    if (
      response?.type !== "ARCGIS_OAUTH_CODE" || response.version !== 1 ||
      response.state !== state || typeof response.code !== "string" ||
      !response.code || response.code.length > 4096
    ) throw new Error("Unexpected Teams OAuth response.");
    readAttempt(storage, state);

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: teamsOAuth.clientId,
      code: response.code,
      redirect_uri: teamsOAuth.redirectUri,
      code_verifier: verifier,
      f: "json"
    });
    const controller = new AbortController();
    const exchangeTimer = setTimeout(() => controller.abort(), 30000);
    let tokenResponse;
    try {
      const exchangeUrl = `${teamsOAuth.portalUrl}/sharing/rest/oauth2/token`;
      tokenResponse = await fetcher(exchangeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      if (!tokenResponse.ok) throw new Error("ArcGIS token exchange failed.");
      const payload = await tokenResponse.json();
      const lifetime = Number(payload?.expires_in);
      if (payload?.error || typeof payload?.access_token !== "string" || !payload.access_token || !Number.isFinite(lifetime) || lifetime <= 30) {
        throw new Error("ArcGIS token response is invalid or expired.");
      }
      const expiresAt = Date.now() + lifetime * 1000;
      if (!Number.isFinite(expiresAt)) throw new Error("ArcGIS token expiration is invalid.");
      const credential = {
        type: "ARCGIS_OAUTH_CREDENTIAL",
        version: 1,
        portalUrl: teamsOAuth.portalUrl,
        clientId: teamsOAuth.clientId,
        accessToken: payload.access_token,
        expiresAt
      };
      if (typeof payload.refresh_token === "string" && payload.refresh_token) {
        const refreshLifetime = Number(payload.refresh_token_expires_in);
        if (!Number.isFinite(refreshLifetime) || refreshLifetime <= 30) {
          throw new Error("ArcGIS returned an invalid refresh credential.");
        }
        credential.refreshToken = payload.refresh_token;
        credential.refreshExpiresAt = Date.now() + refreshLifetime * 1000;
      }
      return credential;
    } finally {
      clearTimeout(exchangeTimer);
    }
  } finally {
    clearTimeout(timer);
    storage.removeItem(key);
  }
}
