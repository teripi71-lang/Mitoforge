/**
 * The Hybrid mode button is hidden; a saved "hybrid" mode falls back to Strength; KB Circuit still works.
 * Sample profile only.
 */
import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://127.0.0.1:4173/index.html";
function assert(c, m) { if (!c) throw new Error(m); }
const id = "t1";
const seed = {
  mf_onboarding_complete: "complete", mf_interface_mode: "advanced",
  mf_profiles: JSON.stringify([{ id, name: "Alex", age: 55, goal: "longevity", glp1: "no", avoid: "" }]),
  mf_active_profile: JSON.stringify(id),
  [`mf_${id}_train_mode`]: JSON.stringify("hybrid")
};
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
await page.addInitScript(d => { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, seed);
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.locator(".nav-btn").filter({ hasText: /Workout|Training/ }).first().click();
const subs = await page.locator(".workout-sub-btn").allInnerTexts();
const trainBtn = page.locator(".workout-sub-btn", { hasText: /Strength|Train/ }).first();
await trainBtn.click();
await page.waitForTimeout(500);
const btns = (await page.locator("button.btn-sm").allInnerTexts()).map(s => s.trim().toLowerCase());
assert(btns.includes("strength") && btns.includes("kb circuit"), "mode buttons missing: " + JSON.stringify(btns) + " subs " + JSON.stringify(subs));
assert(!btns.includes("hybrid"), "Hybrid button must be hidden: " + JSON.stringify(btns));
await page.getByRole("button", { name: "KB Circuit" }).click();
await page.waitForTimeout(400);
assert(JSON.parse(await page.evaluate(k => localStorage.getItem(k), `mf_${id}_train_mode`)) === "circuit", "KB Circuit should save");
assert(errors.length === 0, errors.join("\n"));
await browser.close();
console.log("hybrid-hidden: OK");
