const requestType = 'arcgis:auth:requestCredential';
const signOutType = 'special-event-monitoring:sign-out';

export function createHostMessageHandler({ frame, origin, allowedPaths, getCredential, getSessionId = () => 0, signOut }) {
  return async event => {
    if (event.origin !== origin || !frame.contentWindow || event.source !== frame.contentWindow) return;
    const source = event.source;
    let path;
    try { path = source.location.pathname; } catch { return; }
    if (!allowedPaths.includes(path)) return;
    if (event.data?.type === signOutType) {
      signOut();
      return;
    }
    if (event.data?.type !== requestType) return;
    const sessionId = getSessionId();
    let credential;
    try {
      // getCredential may renew an expired token before answering.
      credential = await getCredential();
    } catch {
      // Renewal could not reach ArcGIS; the host keeps its session and retries.
      if (sessionId === getSessionId() && source === frame.contentWindow) {
        source.postMessage({ type: 'arcgis:auth:error', error: { name: 'CredentialUnavailable', message: 'Try again.' } }, origin);
      }
      return;
    }
    // signOut must start a new session ID: if renewal was refused, the host has already signed out, so do not sign out again.
    // Also ignore replies for a frame that was replaced while renewal was in progress.
    if (sessionId !== getSessionId() || source !== frame.contentWindow) return;
    if (!credential?.token || !Number.isFinite(credential.expires) || credential.expires <= Date.now() + 30000) {
      source.postMessage({ type: 'arcgis:auth:error', error: { name: 'SessionExpired', message: 'Sign in again.' } }, origin);
      signOut('expired');
      return;
    }
    source.postMessage({
      type: 'arcgis:auth:credential',
      credential: {
        server: credential.server, ssl: credential.ssl, expires: credential.expires,
        token: credential.token, userId: credential.userId
      }
    }, origin);
  };
}
