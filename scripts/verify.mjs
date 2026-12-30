import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { TOUR_STEPS } from "../guided-tour.mjs";

const root = resolve(new URL("..", import.meta.url).pathname.replace(/^\/(.:)/, "$1"));
const required = [
  "guided-tour.mjs",
  "guided-tour.css",
  "docs/SPECIAL-EVENTS-VIDEO-TOUR.md",
  "tests/guided-tour.test.mjs"
];
await Promise.all(required.map((path) => access(resolve(root, path))));
const [index, settings, tour, docs] = await Promise.all([
  readFile(resolve(root, "index.html"), "utf8"),
  readFile(resolve(root, "settings.html"), "utf8"),
  readFile(resolve(root, "guided-tour.mjs"), "utf8"),
  readFile(resolve(root, "docs/SPECIAL-EVENTS-VIDEO-TOUR.md"), "utf8")
]);
const checks = [
  [index.includes("guided-tour.css") && index.includes("resumeVideoTour"), "Operations Map includes the tour"],
  [settings.includes('id="startVideoTour"') && settings.includes('id="helpStartVideoTour"') && settings.includes("Interactive guided tour"), "Help includes both tour launchers and the discoverability banner"],
  [settings.includes("Demo Video - Esri Access") && !settings.includes("<video"), "Help refers to the existing demo-video link without duplicating video"],
  [settings.includes("guided-tour.css?v=2") && settings.includes("guided-tour.mjs?v=2") && index.includes("guided-tour.css?v=2") && index.includes("guided-tour.mjs?v=2"), "tour assets use the current cache buster"],
  [TOUR_STEPS.length === 20, "tour has all 20 reviewed steps"],
  [TOUR_STEPS.every((step) => step.narration && step.text && step.target), "every step is complete"],
  [tour.includes('aria-modal", "false"'), "tour is explicitly nonmodal"],
  [tour.includes("launcherId") && tour.includes("writeTourState") && tour.includes("clearTourState") && tour.includes("special-events-tour-restore-launcher"), "cross-page launcher focus state is preserved and cleared"],
  [tour.includes("Narration") && tour.includes("Preview voice") && tour.includes("Replay step") && tour.includes("MARK"), "narration controls and Mark preference remain available"],
  [docs.includes("Captions/transcript:**) unavailable") || docs.includes("Captions/transcript:** unavailable"), "caption status is documented"],
  [!tour.includes("fetch(") && !tour.includes(".click(") && !tour.includes("applyEdits") && !tour.includes("queryFeatures"), "tour invokes no network, data, file-picker, playback, export, or edit action"]
];
for (const [ok, label] of checks) {
  if (!ok) throw new Error(`Verification failed: ${label}`);
  console.log(`ok - ${label}`);
}
console.log(`Verified ${TOUR_STEPS.length} video-aligned steps.`);
