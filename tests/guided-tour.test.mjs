import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import {
  TOUR_STEPS,
  VIDEO_DURATION,
  TOUR_STORAGE_KEYS,
  readTourState,
  writeTourState,
  clearTourState,
  loadNarrationPreferences,
  saveNarrationPreferences,
  rankVoices,
  resolveTarget
} from "../guided-tour.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(resolve(root, path), "utf8");
const seconds = (stamp) => stamp.split(":").reduce((total, value) => total * 60 + Number(value), 0);

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
    values
  };
}

test("tour follows video order and stays within the requested size", () => {
  assert.equal(VIDEO_DURATION, "04:32");
  assert.equal(TOUR_STEPS.length, 20);
  assert.deepEqual([...TOUR_STEPS].map((step) => seconds(step.video)), [...TOUR_STEPS].map((step) => seconds(step.video)).sort((a, b) => a - b));
  assert.equal(TOUR_STEPS.at(0).page, "settings.html");
  assert.equal(TOUR_STEPS.at(-1).page, "settings.html");
  assert.ok(TOUR_STEPS.some((step) => step.page === "index.html"));
});

test("every step has complete visible text and human narration", () => {
  for (const [index, step] of TOUR_STEPS.entries()) {
    assert.ok(step.chapter, `step ${index + 1} chapter`);
    assert.ok(step.title.length >= 8, `step ${index + 1} title`);
    assert.ok(step.text.length >= 30, `step ${index + 1} visible text`);
    assert.ok(step.narration.length >= 30, `step ${index + 1} narration`);
    assert.ok(!/https?:|\b[0-9a-f]{32}\b/i.test(step.narration), `step ${index + 1} narration avoids raw links and ids`);
  }
});

test("target resolver supports selectors, fallbacks, and functions", () => {
  const expected = { id: "fallback" };
  const rootStub = { querySelector: (selector) => selector === "#fallback" ? expected : null };
  assert.equal(resolveTarget(["#missing", "#fallback"], rootStub), expected);
  assert.equal(resolveTarget((root) => root.querySelector("#fallback"), rootStub), expected);
});

test("Mark voice ranking prefers same-language premium Mark and explicit choices", () => {
  const voices = [
    { name: "Browser Default", lang: "en-US", default: true },
    { name: "Microsoft Mark", lang: "en-US", default: false },
    { name: "Microsoft Mark Natural", lang: "en-US", default: false },
    { name: "Mark Neural German", lang: "de-DE", default: false }
  ];
  assert.equal(rankVoices(voices, "en-GB").name, "Microsoft Mark Natural");
  assert.equal(rankVoices(voices, "en-GB", "Browser Default").name, "Browser Default");
});

test("voice ranking has same-language, default, and empty fallbacks", () => {
  const voices = [{ name: "French", lang: "fr-FR" }, { name: "System", lang: "de-DE", default: true }];
  assert.equal(rankVoices(voices, "fr-CA").name, "French");
  assert.equal(rankVoices(voices, "ja-JP").name, "System");
  assert.equal(rankVoices([], "en-US"), null);
});

test("narration is opt-in and persists only approved non-sensitive fields", () => {
  const storage = memoryStorage();
  assert.deepEqual(loadNarrationPreferences(storage), { enabled: false, voiceName: "", rate: 0.95 });
  const saved = saveNarrationPreferences({ enabled: true, voiceName: "Microsoft Mark Natural", rate: 4, text: "secret" }, storage);
  assert.deepEqual(saved, { enabled: true, voiceName: "Microsoft Mark Natural", rate: 0.95 });
  const raw = JSON.parse(storage.getItem(TOUR_STORAGE_KEYS.narration));
  assert.deepEqual(Object.keys(raw).sort(), ["enabled", "rate", "voiceName"]);
  assert.equal(JSON.stringify(raw).includes("secret"), false);
  assert.deepEqual(loadNarrationPreferences(storage), saved);
});

test("cross-page state preserves the launcher and clears on exit or finish", () => {
  const storage = memoryStorage();
  const saved = writeTourState({ index: 8, launcherId: "helpStartVideoTour", launcherPage: "settings.html", ignored: "no" }, storage);
  assert.deepEqual(saved, { index: 8, launcherId: "helpStartVideoTour", launcherPage: "settings.html" });
  assert.deepEqual(readTourState(storage), saved);
  clearTourState(storage);
  assert.equal(readTourState(storage), null);
});

test("Help prominently exposes both safe launchers and the existing video link", async () => {
  const [settings, index, css, source] = await Promise.all([read("settings.html"), read("index.html"), read("guided-tour.css"), read("guided-tour.mjs")]);
  assert.match(settings, /id="startVideoTour"/);
  assert.match(settings, /id="helpStartVideoTour"/);
  assert.match(settings, /Interactive guided tour/);
  assert.match(settings, /Demo Video - Esri Access/);
  assert.match(settings, /\$\("startVideoTour"\)\.onclick=\(\)=>startVideoTour\(0\)/);
  assert.match(settings, /\$\("helpStartVideoTour"\)\.onclick=\(\)=>startVideoTour\(0\)/);
  assert.match(settings, /special-events-tour-restore-launcher/);
  assert.match(css, /\.guided-tour-banner/);
  assert.match(css, /grid-template-columns: 1fr/);
  assert.match(source, /launcherId/);
  assert.deepEqual(TOUR_STEPS[0].target.slice(0, 2), ["#helpStartVideoTour", "#startVideoTour"]);
  assert.equal(TOUR_STEPS.at(-1).target[0], "#helpStartVideoTour");
  assert.match(settings, /guided-tour\.css\?v=2/);
  assert.match(settings, /guided-tour\.mjs\?v=2/);
  assert.match(index, /guided-tour\.css\?v=2/);
  assert.match(index, /guided-tour\.mjs\?v=2/);
  assert.match(index, /resumeVideoTour\(\)/);
});

test("speech cancellation covers steps, navigation, exit, and page lifecycle", async () => {
  const source = await read("guided-tour.mjs");
  assert.match(source, /async function show[\s\S]*?cancelSpeech\(\)/);
  assert.match(source, /function exit[\s\S]*?cancelSpeech\(\)/);
  assert.match(source, /beforeunload[\s\S]*?speechSynthesis\?\.cancel/);
  assert.match(source, /pagehide[\s\S]*?speechSynthesis\?\.cancel/);
  assert.match(source, /tourNarration[\s\S]*?else cancelSpeech\(\)/);
  assert.match(source, /special-events-tour-escape/);
});

test("unsupported Web Speech API has a complete visible fallback", async () => {
  const source = await read("guided-tour.mjs");
  assert.match(source, /if \(!speech \|\| !Utterance\)/);
  assert.match(source, /Spoken narration is not supported in this browser/);
  assert.match(source, /All tour instructions remain visible/);
});

test("tour source cannot invoke prohibited production or billable actions", async () => {
  const source = await read("guided-tour.mjs");
  const prohibited = [
    /\.click\s*\(/,
    /\bexportCsv\s*\(/,
    /\brefresh\s*\(/,
    /\btogglePlayback\s*\(/,
    /\bapplyEdits\b/,
    /\bqueryFeatures\b/,
    /\bgeocode\b/i,
    /\broute\.solve\b/i,
    /showOpenFilePicker|showSaveFilePicker/,
    /getUserMedia|geolocation\.getCurrentPosition/
  ];
  for (const pattern of prohibited) assert.doesNotMatch(source, pattern);
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /before\s*:/);
});

test("tour accessibility and safe navigation controls are present", async () => {
  const [source, css] = await Promise.all([read("guided-tour.mjs"), read("guided-tour.css")]);
  assert.match(source, /aria-modal", "false"/);
  for (const label of ["Back", "Next", "Finish", "Exit", "Replay step", "Preview voice"]) assert.ok(source.includes(label));
  assert.match(source, /WAIT_MS = 10000/);
  assert.match(source, /priorFocus\?\.focus/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /max-width: 650px/);
});
