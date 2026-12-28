import { expect, type Page } from "@playwright/test";
import { albumTitle } from "../lib/saved-albums";
import { THEME_KEY, type Theme } from "../lib/theme";
import type { StoredPlannerResult } from "../lib/types";
import busyPlan from "./fixtures/busy-plan.json";
import plan from "./fixtures/plan.json";

export const THEMES: Theme[] = ["day", "night"];

/** Starts the browser with a theme already chosen. Day is what someone who never chose gets. */
export async function startIn(page: Page, theme: Theme) {
  if (theme === "day") return;
  await page.addInitScript(([key, choice]) => localStorage.setItem(key, choice), [THEME_KEY, theme]);
}

export async function choose(page: Page, triggerName: string, optionName: string) {
  await page.getByRole("combobox", { name: triggerName }).click();
  await page.getByRole("option", { name: optionName, exact: true }).click();
}

/** Opens a planner step, with the steps before it filled in for one 8 × 4 ft sunny raised bed. */
export async function openPlannerStep(page: Page, step: 1 | 2 | 3, experience = "First garden") {
  await page.goto("/planner");
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  if (step === 1) return;

  await page.getByLabel("ZIP Code *").fill("80205");
  await choose(page, "Garden Type *", "Raised beds");
  await page.locator("label", { hasText: experience }).click();
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  if (step === 2) return;

  await page.getByLabel("Width (feet) *").first().fill("8");
  await page.getByLabel("Length (feet) *").first().fill("4");
  await choose(page, "Sun exposure *", "Full sun (6+ hours)");
  await page.getByRole("button", { name: "Next: What to grow" }).click();
  await expect(page.getByText("Step 3 of 3")).toBeVisible();
}

/** Walks the three planner steps for one 8 × 4 ft sunny raised bed of vegetables. */
export async function planGarden(page: Page, experience?: string) {
  await openPlannerStep(page, 3, experience);
  await page.getByRole("checkbox", { name: "Vegetables" }).click();
  await page.getByRole("button", { name: "Generate My Garden" }).click();

  await expect(page).toHaveURL(/\/planner\/result/);
  await expect(page.locator("#album-headline")).toBeVisible();
}

/** "plan" has two beds and nothing done yet. "busy-plan" has one bed, stamps, quests, a chat and an earlier season. */
export type Fixture = "plan" | "busy-plan";
const GARDENS: Record<Fixture, { result: StoredPlannerResult; history: unknown[] }> = {
  plan: { result: plan as unknown as StoredPlannerResult, history: [] },
  "busy-plan": { result: busyPlan.result as unknown as StoredPlannerResult, history: busyPlan.history },
};

/** Starts the browser with saved gardens, the same every time. The first one is the one that's open. */
export async function seedPlan(page: Page, fixture: Fixture = "plan", ...more: Fixture[]) {
  const albums = [fixture, ...more].map((name) => {
    const { result } = GARDENS[name];
    return { id: result.generatedAt, savedAt: result.generatedAt, title: albumTitle(result), result };
  });
  const { result, history } = GARDENS[fixture];
  await page.addInitScript(
    ([stored, saved, seasons]) => {
      sessionStorage.setItem("soilmate_planner_result", stored);
      localStorage.setItem("soilmate_albums", saved);
      if (seasons !== "[]") localStorage.setItem("soilmate_garden_history", seasons);
    },
    [JSON.stringify(result), JSON.stringify(albums), JSON.stringify(history)],
  );
}

/** Starts the browser with the planner filled in, but no plan made from it yet. */
export async function seedInput(page: Page) {
  const { plannerInput, generatedAt, selectedPlants } = GARDENS.plan.result;
  await page.addInitScript(
    (stored) => sessionStorage.setItem("soilmate_planner_result", stored),
    JSON.stringify({ plannerInput, generatedAt, selectedPlants }),
  );
}

export async function openResults(page: Page, fixture?: Fixture) {
  await seedPlan(page, fixture);
  await page.goto("/planner/result");
  await expect(page.locator("#album-headline")).toBeVisible();
}
