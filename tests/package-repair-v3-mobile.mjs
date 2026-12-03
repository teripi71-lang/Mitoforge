/**
 * Repair v3: the repaired packages must survive a Drive merge with the old copy. Sample data only.
 */
import { chromium } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173/index.html";
const SYNC = process.env.SYNC_CLIENT || "/home/claude/mitoforge/drive-sync/sync-client.js";
function assert(c, m) { if (!c) throw new Error(m); }

const LOWER_B = ["Barbell RDL", "Step-Up (Slow Step-Down)", "Step Down", "Pallof Press", "Single-Arm KB RDL", "KB Snatch", "KB Swing"];
// the state the phone is in after v2 was undone by sync
const stuck = [
  { id: 1, name: "Lower A · squat", exercises: ["Zercher Squat", "Zercher Split Squat", "Spanish Squat", "Hip Abduction", "Calf Raises"] },
  { id: 2, name: "Upper A · press", exercises: ["Neutral-Grip DB Bench", "Rear Delt Raise"] },
  { id: 3, name: "Lower B · hinge 2 (from Nov 8)", exercises: ["Incline Neutral-Grip DB Press", "Chest Supported Row", "Rear-Delt Raise", "Neutral-Grip Pulldown", "Overhead Cable Triceps Extension"] },
  { id: 4, name: "Upper B · pull (from Nov 8)", exercises: ["Incline Neutral-Grip DB Press", "Rear Delt Raise", "Neutral-Grip Lat Pulldown", "Lateral Raise"] }
];
const id = "t1";
const seed = {
  mf_onboarding_complete: "complete", mf_interface_mode: "advanced",
  mf_profiles: JSON.stringify([{ id, name: "Alex", age: 55, goal: "longevity", glp1: "no", avoid: "" }]),
  mf_active_profile: JSON.stringify(id),
  mf_str_templates: JSON.stringify(stuck),
  mf_pkg_repair_v2_done: "true"
};
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
await page.addInitScript(d => { if (!localStorage.getItem("__s")) { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); localStorage.setItem("__s", "1"); } }, seed);
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.getByText("Workout packages fixed").first().waitFor({ timeout: 6000 });
const t = await page.evaluate(() => JSON.parse(localStorage.getItem("mf_str_templates")));
const lb = t.find(x => x.id === 3), ub = t.find(x => x.id === 4);
assert(lb.name === "Lower B · hinge (from Nov 8)" && JSON.stringify(lb.exercises) === JSON.stringify(LOWER_B), "lower B " + JSON.stringify(lb));
assert(JSON.stringify(ub.exercises) === JSON.stringify(["Incline Neutral-Grip DB Press", "Rear-Delt Raise", "Neutral-Grip Pulldown", "Lateral Raise"]), "upper B " + JSON.stringify(ub.exercises));
assert(JSON.stringify(t.map(x => x.id)) === "[1,2,3,4]", "order untouched");
assert(JSON.stringify(t[0]) === JSON.stringify(stuck[0]) && JSON.stringify(t[1]) === JSON.stringify(stuck[1]), "Lower A and Upper A untouched");
assert(JSON.parse(await page.evaluate(() => localStorage.getItem("mf_str_templates_backup_pkgfix3"))).length === 4, "backup v3");

// the real merge: Drive still holds the OLD copies (same ids). The repaired copies must win.
const { mergeEntryArrays } = require(SYNC);
const merged = mergeEntryArrays(t, stuck).merged;
assert(JSON.stringify(merged.find(x => x.id === 3).exercises) === JSON.stringify(LOWER_B), "Lower B lost the merge");
assert(merged.find(x => x.id === 4).exercises.includes("Rear-Delt Raise") && !merged.find(x => x.id === 4).exercises.includes("Rear Delt Raise"), "Upper B lost the merge");
assert(merged.length === 4, "no duplicates");

// second launch: nothing changes
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const t2 = await page.evaluate(() => JSON.parse(localStorage.getItem("mf_str_templates")));
assert(JSON.stringify(t2) === JSON.stringify(t), "second run must not change anything");
assert(errors.length === 0, errors.join("\n"));
await browser.close();
console.log("package-repair-v3: OK");
