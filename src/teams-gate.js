/* Teams child-page gate. Load as a classic script in <head> with
   data-app-name, data-app-slug and data-pages attributes. Outside the Teams
   host it does nothing, so standalone pages behave as before. */
(function () {
  "use strict";
  var script = document.currentScript;
  var portal = "https://publicsafety.maps.arcgis.com/sharing/rest";
  var appName = script.dataset.appName || "the application";
  var signOutType = (script.dataset.appSlug || "arcgis-app") + ":sign-out";
  var basePath = new URL("../", script.src).pathname;
  var pagePaths = (script.dataset.pages || "index.html").split(/\s*,\s*/).map(function (name) { return basePath + name; });
  var params = new URLSearchParams(location.search);
  var hosted = window.parent !== window &&
    params.get("arcgis-auth-origin") === location.origin &&
    params.get("arcgis-auth-portal") === portal;

  function withAuthParams(href) {
    var url = new URL(href, location.href);
    if (!hosted || url.origin !== location.origin || pagePaths.indexOf(url.pathname.replace(/\/$/, "/index.html")) < 0) return url.href;
    url.searchParams.set("arcgis-auth-origin", location.origin);
    url.searchParams.set("arcgis-auth-portal", portal);
    return url.href;
  }

  var api = {
    hosted: hosted,
    withAuthParams: withAuthParams,
    signedIn: function () {},
    signedOut: function () {},
    requestSignOut: function () { return false; }
  };
  window.TeamsGate = api;
  if (!hosted) return;

  document.documentElement.classList.add("teams-hosted");
  var style = document.createElement("style");
  style.textContent =
    "html.teams-hosted.teams-gate-open body > :not(.teams-gate) { visibility: hidden; }" +
    ".teams-gate { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center; padding: 1rem; background: #071824; color: #f4f7f9; font-family: system-ui, sans-serif; }" +
    ".teams-gate[hidden] { display: none; }" +
    ".teams-gate-card { width: min(28rem, 100%); box-sizing: border-box; padding: 2rem; background: #0c2231; border-top: 4px solid #f2a900; text-align: center; }" +
    ".teams-gate-card h1 { color: #f2a900; font-size: 1.5rem; }" +
    ".teams-gate-card button { padding: .7rem 1rem; background: #f2a900; color: #071824; border: 0; font: inherit; font-weight: bold; cursor: pointer; }" +
    ".teams-gate-card button:disabled { opacity: .6; }" +
    ".teams-gate-error { color: #ffb2b2; }" +
    ".teams-gate[data-state=\"checking\"] .teams-gate-signin, .teams-gate:not([data-state=\"checking\"]) .teams-gate-checking { display: none; }" +
    ".teams-gate-spinner { width: 2.25rem; height: 2.25rem; margin: 0 auto 1rem; border: 3px solid rgba(242, 169, 0, .25); border-top-color: #f2a900; border-radius: 50%; animation: teams-gate-spin .9s linear infinite; }" +
    "@keyframes teams-gate-spin { to { transform: rotate(360deg); } }" +
    "@media (prefers-reduced-motion: reduce) { .teams-gate-spinner { animation-duration: 2.5s; } }";
  document.head.appendChild(style);
  document.documentElement.classList.add("teams-gate-open");

  var gate = document.createElement("section");
  gate.className = "teams-gate";
  gate.dataset.state = "checking";
  gate.setAttribute("aria-label", "ArcGIS sign-in");
  gate.innerHTML =
    '<div class="teams-gate-card">' +
      '<div class="teams-gate-checking" role="status"><div class="teams-gate-spinner" aria-hidden="true"></div><h1></h1><p>Checking your ArcGIS session\u2026</p></div>' +
      '<div class="teams-gate-signin"><h1>Sign in to continue</h1><p></p><button type="button">Sign in</button></div>' +
      '<p class="teams-gate-error" role="alert"></p>' +
    '</div>';
  gate.querySelector(".teams-gate-checking h1").textContent = "Opening " + appName;
  gate.querySelector(".teams-gate-signin p").textContent = "Sign in with ArcGIS to open " + appName + ".";
  var button = gate.querySelector("button");
  var error = gate.querySelector(".teams-gate-error");
  var retry = null;

  function setInert(value) {
    if (!document.body) return;
    Array.prototype.forEach.call(document.body.children, function (child) { if (child !== gate) child.inert = value; });
  }
  function mount() {
    if (!gate.isConnected) document.body.insertBefore(gate, document.body.firstChild);
    if (!gate.hidden) setInert(true);
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount, { once: true });

  api.signedIn = function () {
    error.textContent = "";
    gate.hidden = true;
    document.documentElement.classList.remove("teams-gate-open");
    setInert(false);
  };
  api.requestSignOut = function () {
    window.parent.postMessage({ type: signOutType }, location.origin);
    return true;
  };
  // Without a retry callback the button asks the Teams host to show its sign-in screen.
  api.signedOut = function (message, retryCallback) {
    retry = retryCallback || null;
    gate.dataset.state = "signed-out";
    gate.hidden = false;
    document.documentElement.classList.add("teams-gate-open");
    error.textContent = message || "";
    if (document.body) mount();
  };
  button.addEventListener("click", function () {
    if (!retry) { api.requestSignOut(); return; }
    button.disabled = true;
    error.textContent = "";
    gate.dataset.state = "checking";
    Promise.resolve().then(retry).then(function () { api.signedIn(); }, function () {
      api.signedOut("Sign-in failed or was cancelled. Please try again.", retry);
    }).then(function () { button.disabled = false; });
  });

  document.addEventListener("click", function (event) {
    var anchor = event.target.closest && event.target.closest("a[href]");
    if (anchor && !anchor.target) anchor.href = withAuthParams(anchor.href);
  }, true);
})();
