import { expect, type Page } from "@playwright/test";
import { albumTitle } from "../lib/saved-albums";
import type { StoredPlannerResult } from "../lib/types";
import plan from "./fixtures/plan.json";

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
  await page.locator(".experience-option", { hasText: experience }).click();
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

/** Starts the browser with one saved garden, the same every time. */
export async function seedPlan(page: Page) {
  const result = plan as unknown as StoredPlannerResult;
  const album = { id: result.generatedAt, savedAt: result.generatedAt, title: albumTitle(result), result };
  await page.addInitScript(
    ([stored, albums]) => {
      sessionStorage.setItem("soilmate_planner_result", stored);
      localStorage.setItem("soilmate_albums", albums);
    },
    [JSON.stringify(result), JSON.stringify([album])],
  );
}
