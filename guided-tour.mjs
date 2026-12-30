const TOUR_KEY = "special-event-monitoring.videoTour.resume.v1";
const PREF_KEY = "special-event-monitoring.videoTour.narration.v1";
const WAIT_MS = 10000;
const MARK_QUALITY = /\b(natural|neural|enhanced|premium)\b/i;
const MARK = /\bmark\b/i;

export const VIDEO_DURATION = "04:32";

export const TOUR_STEPS = Object.freeze([
  { page: "settings.html", chapter: "Orientation", video: "00:00", target: ["#helpStartVideoTour", "#startVideoTour", "#demoVideoTab", ".tabs"], title: "Follow the recorded audit story", text: "This guided tour follows the Special Events Audit recording while using the current production interface. It only reveals and explains controls; it never creates or changes audit data.", narration: "Welcome. We’ll follow the recorded Special Events Audit story in the current app. The tour is view-only and won’t create or change audit data." },
  { page: "index.html", chapter: "Operations view", video: "00:35", target: [".header-brand-group", ".app-header"], title: "Open the authenticated operations view", text: "The recording enters the event-monitoring map. In the current app, verify the signed-in identity and operational context before reviewing activity.", narration: "The recording now enters the monitoring map. First, verify the signed-in identity and make sure you’re in the expected operational context." },
  { page: "index.html", chapter: "Filter", video: "00:43", target: "#eventSelect", title: "Choose an event", text: "Select an existing event, or keep All events for the complete authorized view. The tour does not change this selection.", narration: "Choose an existing event when you need a focused review, or keep All events for the complete authorized view. The tour leaves your selection unchanged." },
  { page: "index.html", chapter: "Filter", video: "00:54", target: ["#dateFilterToggle", "#dateFilterFields"], title: "Set the audit period", text: "Date filtering limits the history to the From and To values. Turning it off uses all available dates; this current option was added after the recording.", narration: "Set the audit period with the date filter. Turning it off uses all available dates, a capability added after the video was recorded." },
  { page: "index.html", chapter: "Filter", video: "01:03", target: "#applyButton", title: "Apply only when ready", text: "Apply reloads the authorized audit history for the chosen scope. This tour points to the control but never runs the query for you.", narration: "When the scope is ready, Apply reloads the authorized audit history. I’ll only point out the control and won’t run the query." },
  { page: "index.html", chapter: "Map review", video: "01:12", target: ["#viewDiv", ".map-card"], title: "Read the spatial picture", text: "The map combines current staffing with reconstructed audit positions and movement trails. Trails connect observed audit locations; they are not routed paths.", narration: "The map combines current staffing with reconstructed audit positions and movement trails. Remember that trails connect observed locations; they aren’t routed paths." },
  { page: "index.html", chapter: "Workflow design", video: "01:20", target: ["calcite-shell-panel[slot='panel-end']", "#assetList"], title: "Connect assets to workflow history", text: "The recording shows the Workflow Manager design behind qualifying movements and deletes. In this app, workflow status appears with each audited asset and timeline entry.", narration: "The recording shows the Workflow Manager design behind qualifying movements and deletes. Here, its delivery status appears beside each asset and timeline entry." },
  { page: "index.html", chapter: "Workflow design", video: "01:45", target: "#assetList", title: "Select an existing asset", text: "Selecting a listed asset safely focuses its existing history, map position, and playback scope. The tour does not select a record automatically.", narration: "Select an existing asset to focus its history, map position, and playback scope. The tour won’t choose a record for you." },
  { page: "index.html", chapter: "Workflow design", video: "02:25", target: ["#timeline", "#assetSummary"], title: "Review delivery status", text: "Read the ordered changes and any Workflow status or job ID. Not required means the audit record did not need a Workflow Manager job under the configured policy.", narration: "Review the ordered changes and any workflow status or job identifier. Not required means that record didn’t need a Workflow Manager job under the configured policy." },
  { page: "index.html", chapter: "Current audit app", video: "02:35", target: ".kpi-grid", title: "Reconcile the headline counts", text: "Active assets, adds, moves, distance, and deletes all use the active filter window. Treat these as a quick reconciliation before deeper review.", narration: "Use active assets, adds, moves, distance, and deletes as a quick reconciliation before you review individual records." },
  { page: "index.html", chapter: "Current audit app", video: "02:49", target: "#resetExtentButton", title: "Return to the filtered extent", text: "After an asset-focused review, this clears the focus and restores the complete filtered map without editing any record.", narration: "After reviewing one asset, Return to filtered extent clears the focus and restores the complete filtered map without editing anything." },
  { page: "index.html", chapter: "Current audit app", video: "03:02", target: ["arcgis-zoom", "#viewDiv"], title: "Use the current map tools", text: "Zoom and Home support navigation. Layers, Basemaps, and Bookmarks are available on the opposite side of the map; these component-based tools postdate the recording.", narration: "Use Zoom and Home for navigation. Layers, Basemaps, and Bookmarks are on the other side of the map. These component-based tools were added after the recording." },
  { page: "index.html", chapter: "Playback", video: "03:18", target: "#playButton", title: "Reconstruct change over time", text: "Play all assets animates the filtered picture. After you select an asset, the same control plays only that asset. The tour never starts playback automatically.", narration: "Play all assets reconstructs the filtered picture over time. With an asset selected, the same control plays only that asset. I won’t start it automatically." },
  { page: "index.html", chapter: "Playback", video: "03:28", target: "#timeSlider", title: "Scrub to a moment", text: "Move the playback-time slider to inspect a specific point in the window. The label below reports the reconstructed time.", narration: "Move the playback-time slider to inspect a specific moment. The label below reports the reconstructed time." },
  { page: "index.html", chapter: "Playback", video: "03:38", target: ["#speedSlider", "#speedLabel"], title: "Adjust playback speed", text: "Choose a comfortable client-side playback speed from 0.25× to 4×. This changes presentation only.", narration: "Choose a comfortable playback speed from one quarter to four times normal. This changes presentation only." },
  { page: "index.html", chapter: "Playback", video: "03:48", target: [".movement-legend", "#viewDiv"], title: "Interpret movement endpoints", text: "Gold marks the first location and cyan marks the latest location in a reconstructed trail. Endpoint arrows can be disabled in browser-local settings.", narration: "Gold marks a trail’s first location, and cyan marks its latest location. You can hide these endpoint arrows with a browser-local setting." },
  { page: "index.html", chapter: "Review", video: "03:58", target: ["#assetSummary", "#timeline"], title: "Read the selected-asset summary", text: "The summary confirms playback scope, source key, and workflow delivery. The timeline remains the visible, ordered evidence for that asset.", narration: "The summary confirms playback scope, source key, and workflow delivery. The timeline provides the visible, ordered evidence for that asset." },
  { page: "index.html", chapter: "Review", video: "04:07", target: "#exportButton", title: "Export remains a manual decision", text: "Export filtered audit CSV downloads the currently loaded rows. Verify the filter, generation time, and signed-in user first; the tour never generates or downloads a report.", narration: "Export is always a manual decision. Verify the filter, generation time, and signed-in user first. The tour won’t generate or download anything." },
  { page: "index.html", chapter: "Current safeguards", video: "04:14", target: ["#settingsAction", ".header-session-nav"], title: "Use Settings and Help for current guidance", text: "Settings stores presentation defaults only, and Help documents current behavior. No browser preference changes portal content or Workflow Manager data.", narration: "Settings stores presentation defaults only, and Help documents current behavior. Browser preferences never change portal content or Workflow Manager data." },
  { page: "settings.html", chapter: "Current safeguards", video: "04:18", target: ["#helpStartVideoTour", "#helpPanel", "#configurationPanel", "main"], title: "Keep the recorded workflow in context", text: "The recording ends with supporting information. This current page preserves later capabilities—identity checks, date-filter choices, single-asset playback, map components, refresh guidance, and safe browser-local defaults.", narration: "The recording ends with supporting information. This page keeps the newer identity, filtering, playback, map, refresh, and browser-local guidance in one safe place." }
]);

export function pageName(pathname = globalThis.location?.pathname || "") {
  const name = pathname.split("/").pop();
  return name || "index.html";
}

export function readTourState(storage = globalThis.sessionStorage) {
  try {
    const value = JSON.parse(storage?.getItem(TOUR_KEY) || "null");
    if (!value || !Number.isInteger(value.index)) return null;
    return {
      index: value.index,
      launcherId: typeof value.launcherId === "string" ? value.launcherId : "",
      launcherPage: typeof value.launcherPage === "string" ? value.launcherPage : ""
    };
  } catch {
    storage?.removeItem(TOUR_KEY);
    return null;
  }
}

export function writeTourState(state, storage = globalThis.sessionStorage) {
  const safe = {
    index: Number.isInteger(state.index) ? state.index : 0,
    launcherId: typeof state.launcherId === "string" ? state.launcherId : "",
    launcherPage: typeof state.launcherPage === "string" ? state.launcherPage : ""
  };
  storage?.setItem(TOUR_KEY, JSON.stringify(safe));
  return safe;
}

export function clearTourState(storage = globalThis.sessionStorage) {
  storage?.removeItem(TOUR_KEY);
}

export function normalizeLocale(locale = "en-US") {
  return String(locale || "en-US").toLowerCase().split("-")[0];
}

export function rankVoices(voices = [], locale = "en-US", selectedName = "") {
  const list = [...voices];
  const explicit = selectedName && list.find((voice) => voice.name === selectedName);
  if (explicit) return explicit;
  const language = normalizeLocale(locale);
  const score = (voice) => {
    const same = normalizeLocale(voice.lang) === language;
    const mark = MARK.test(voice.name || "");
    const quality = MARK_QUALITY.test(voice.name || "");
    if (same && mark && quality) return 500;
    if (same && mark) return 400;
    if (same) return 300 + (voice.default ? 20 : 0) + (quality ? 10 : 0);
    if (voice.default) return 200;
    return 100 + (mark ? 5 : 0);
  };
  return list.sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name)))[0] || null;
}

export function loadNarrationPreferences(storage = globalThis.localStorage) {
  const defaults = { enabled: false, voiceName: "", rate: 0.95 };
  try {
    const value = JSON.parse(storage?.getItem(PREF_KEY) || "{}");
    return { enabled: value.enabled === true, voiceName: typeof value.voiceName === "string" ? value.voiceName : "", rate: 0.95 };
  } catch { return defaults; }
}

export function saveNarrationPreferences(preferences, storage = globalThis.localStorage) {
  const safe = { enabled: preferences.enabled === true, voiceName: String(preferences.voiceName || ""), rate: 0.95 };
  storage?.setItem(PREF_KEY, JSON.stringify(safe));
  return safe;
}

export function resolveTarget(target, root = document) {
  if (typeof target === "function") return target(root);
  const selectors = Array.isArray(target) ? target : [target];
  for (const selector of selectors) {
    if (!selector) continue;
    const found = root.querySelector(selector);
    if (found) return found;
  }
  return null;
}

export async function waitForTarget(target, { root = document, timeout = WAIT_MS } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const found = resolveTarget(target, root);
    const visible = found && !found.hidden && (typeof found.getClientRects !== "function" || found.getClientRects().length > 0);
    if (visible) return found;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return null;
}

function relativePage(page) {
  const url = new URL(page, location.href);
  return window.TeamsGate?.withAuthParams ? window.TeamsGate.withAuthParams(url.href) : url.href;
}

function createCard() {
  const host = document.createElement("section");
  host.id = "videoGuidedTour";
  host.className = "tour-card";
  host.setAttribute("role", "dialog");
  host.setAttribute("aria-modal", "false");
  host.setAttribute("aria-labelledby", "tourTitle");
  host.innerHTML = `
    <div class="tour-topline"><span id="tourProgress"></span><span id="tourVideo"></span></div>
    <p id="tourChapter" class="tour-chapter"></p>
    <h2 id="tourTitle"></h2>
    <p id="tourText"></p>
    <p id="tourMissing" class="tour-missing" hidden></p>
    <div class="tour-narration">
      <label><input id="tourNarration" type="checkbox"> Narration</label>
      <label class="tour-voice-label">Voice <select id="tourVoice" aria-label="Narration voice"><option value="">Preferred voice (Mark when available)</option></select></label>
      <div class="tour-speech-actions"><button id="tourPreview" type="button">Preview voice</button><button id="tourReplay" type="button">Replay step</button></div>
      <p id="tourSpeechStatus" role="status"></p>
    </div>
    <div class="tour-actions"><button id="tourExit" type="button">Exit</button><span></span><button id="tourBack" type="button">Back</button><button id="tourNext" type="button">Next</button></div>`;
  document.body.append(host);
  return host;
}

export function createTourController(options = {}) {
  const steps = options.steps || TOUR_STEPS;
  const speech = options.speechSynthesis ?? globalThis.speechSynthesis;
  const Utterance = options.Utterance ?? globalThis.SpeechSynthesisUtterance;
  let index = Number(options.startIndex || 0);
  let card = null;
  let target = null;
  let priorFocus = null;
  let launcherId = options.launcherId || "";
  let launcherPage = options.launcherPage || "";
  let prefs = loadNarrationPreferences(options.storage);
  let voices = [];
  const tourStorage = options.sessionStorage ?? globalThis.sessionStorage;
  const escapeHandler = () => exit(false);

  const cancelSpeech = () => speech?.cancel?.();
  const elements = () => Object.fromEntries(["tourProgress","tourVideo","tourChapter","tourTitle","tourText","tourMissing","tourNarration","tourVoice","tourPreview","tourReplay","tourSpeechStatus","tourExit","tourBack","tourNext"].map((id) => [id, document.getElementById(id)]));

  function refreshVoices() {
    if (!card || !speech) return;
    const e = elements();
    const selected = prefs.voiceName;
    voices = speech.getVoices?.() || [];
    e.tourVoice.replaceChildren(new Option("Preferred voice (Mark when available)", ""));
    for (const voice of voices) e.tourVoice.add(new Option(`${voice.name} (${voice.lang || "language unknown"})`, voice.name));
    e.tourVoice.value = voices.some((voice) => voice.name === selected) ? selected : "";
    const preferred = rankVoices(voices, navigator.language, selected);
    e.tourSpeechStatus.textContent = voices.length ? `Preferred: ${preferred?.name || "browser default"}. Narration rate 0.95×.` : "Voice list is loading; the browser default will be used if needed.";
  }

  function speak(text, force = false) {
    cancelSpeech();
    if (!speech || !Utterance) return;
    if (!force && !prefs.enabled) return;
    const utterance = new Utterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;
    utterance.voice = rankVoices(voices.length ? voices : speech.getVoices?.() || [], navigator.language, prefs.voiceName);
    speech.speak(utterance);
  }

  async function show(nextIndex, { announce = true } = {}) {
    cancelSpeech();
    index = Math.max(0, Math.min(steps.length - 1, nextIndex));
    const step = steps[index];
    if (step.page !== pageName()) {
      writeTourState({ index, launcherId, launcherPage }, tourStorage);
      location.href = relativePage(step.page);
      return;
    }
    target?.classList.remove("tour-target");
    target = await waitForTarget(step.target, { timeout: options.timeout || WAIT_MS });
    const e = elements();
    e.tourProgress.textContent = `Step ${index + 1} of ${steps.length}`;
    e.tourVideo.textContent = `Video reference · ${step.video}`;
    e.tourChapter.textContent = step.chapter;
    e.tourTitle.textContent = step.title;
    e.tourText.textContent = step.text;
    e.tourBack.disabled = index === 0;
    e.tourNext.textContent = index === steps.length - 1 ? "Finish" : "Next";
    e.tourMissing.hidden = Boolean(target);
    e.tourMissing.textContent = target ? "" : "This control is not available yet. You can continue; sign in or let the page finish loading, then return to this step.";
    if (target) {
      target.classList.add("tour-target");
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    writeTourState({ index, launcherId, launcherPage }, tourStorage);
    if (announce && prefs.enabled) speak(step.narration);
    e.tourNext.focus();
  }

  function finish() { exit(true); }
  function exit(completed = false) {
    cancelSpeech();
    target?.classList.remove("tour-target");
    card?.remove();
    card = null;
    clearTourState(tourStorage);
    document.removeEventListener("special-events-tour-escape", escapeHandler);
    speech?.removeEventListener?.("voiceschanged", refreshVoices);
    document.dispatchEvent(new CustomEvent("special-events-tour-exit", { detail: { completed } }));
    if (launcherId && (!launcherPage || launcherPage === pageName())) {
      document.dispatchEvent(new CustomEvent("special-events-tour-restore-launcher", { detail: { launcherId } }));
      const launcher = document.getElementById(launcherId);
      if (launcher && !launcher.closest("[hidden]")) launcher.focus();
      else priorFocus?.focus?.();
    } else {
      priorFocus?.focus?.();
    }
  }

  function bind() {
    const e = elements();
    e.tourNarration.checked = prefs.enabled;
    if (!speech || !Utterance) {
      e.tourNarration.disabled = true;
      e.tourVoice.disabled = true;
      e.tourPreview.disabled = true;
      e.tourReplay.disabled = true;
      e.tourSpeechStatus.textContent = "Spoken narration is not supported in this browser. All tour instructions remain visible.";
    } else {
      refreshVoices();
      speech.addEventListener?.("voiceschanged", refreshVoices);
    }
    e.tourNarration.addEventListener("change", () => {
      prefs.enabled = e.tourNarration.checked;
      saveNarrationPreferences(prefs, options.storage);
      if (prefs.enabled) speak(steps[index].narration); else cancelSpeech();
    });
    e.tourVoice.addEventListener("change", () => {
      prefs.voiceName = e.tourVoice.value;
      saveNarrationPreferences(prefs, options.storage);
      refreshVoices();
    });
    e.tourPreview.addEventListener("click", () => speak("This is your selected narration voice at a calm pace.", true));
    e.tourReplay.addEventListener("click", () => speak(steps[index].narration, true));
    e.tourBack.addEventListener("click", () => show(index - 1));
    e.tourNext.addEventListener("click", () => index === steps.length - 1 ? finish() : show(index + 1));
    e.tourExit.addEventListener("click", () => exit(false));
  }

  function start() {
    priorFocus = document.activeElement;
    if (!launcherId && priorFocus?.id) launcherId = priorFocus.id;
    if (!launcherPage) launcherPage = pageName();
    card = createCard();
    bind();
    document.addEventListener("special-events-tour-escape", escapeHandler);
    show(index, { announce: false });
    return api;
  }

  const api = { start, exit, show, speak, cancelSpeech, get index() { return index; } };
  return api;
}

export function startVideoTour(startIndex = 0, options = {}) {
  return createTourController({ ...options, startIndex }).start();
}

export function resumeVideoTour() {
  const state = readTourState();
  if (state) return startVideoTour(state.index, state);
  const params = new URLSearchParams(location.search);
  if (params.get("tour") === "1") return startVideoTour(0);
  return null;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  addEventListener("beforeunload", () => globalThis.speechSynthesis?.cancel?.());
  addEventListener("pagehide", () => globalThis.speechSynthesis?.cancel?.());
  addEventListener("keydown", (event) => {
    const card = document.getElementById("videoGuidedTour");
    if (card && event.key === "Escape") {
      event.preventDefault();
      document.dispatchEvent(new CustomEvent("special-events-tour-escape"));
    }
  });
}

export const TOUR_STORAGE_KEYS = Object.freeze({ resume: TOUR_KEY, narration: PREF_KEY });
