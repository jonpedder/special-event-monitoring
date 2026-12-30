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
  [settings.includes("startVideoTour") && settings.includes("guided-tour.css"), "Settings includes the launcher"],
  [TOUR_STEPS.length >= 15 && TOUR_STEPS.length <= 25, "tour has 15–25 steps"],
  [TOUR_STEPS.every((step) => step.narration && step.text && step.target), "every step is complete"],
  [tour.includes('aria-modal", "false"'), "tour is explicitly nonmodal"],
  [docs.includes("Captions/transcript:**) unavailable") || docs.includes("Captions/transcript:** unavailable"), "caption status is documented"],
  [!tour.includes("fetch("), "tour makes no network calls"]
];
for (const [ok, label] of checks) {
  if (!ok) throw new Error(`Verification failed: ${label}`);
  console.log(`ok - ${label}`);
}
console.log(`Verified ${TOUR_STEPS.length} video-aligned steps.`);
