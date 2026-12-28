import { expect, test, type Page } from "@playwright/test";
import { collectFocusStops, isVisible, measureRing } from "./focus-ring";
import { openPlannerStep, planGarden, seedPlan, startIn, THEMES } from "./helpers";

const pages: Record<string, (page: Page) => Promise<unknown>> = {
  home: (page) => page.goto("/"),
  "planner step 1": (page) => openPlannerStep(page, 1),
  "planner step 2": (page) => openPlannerStep(page, 2),
  "planner step 3": (page) => openPlannerStep(page, 3),
  results: (page) => planGarden(page),
  "results with two beds": async (page) => {
    await seedPlan(page);
    await page.goto("/planner/result");
    await expect(page.getByRole("tab", { name: /^Bed 2/ })).toBeVisible();
  },
  "results in Layout view": async (page) => {
    await seedPlan(page);
    await page.goto("/planner/result");
    await page.getByRole("radio", { name: "Layout" }).click();
    await page.locator("details").evaluateAll((all) => all.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
  },
  albums: async (page) => {
    await seedPlan(page);
    await page.goto("/albums");
    await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  },
};

for (const theme of THEMES) for (const [name, open] of Object.entries(pages)) {
  test(`every focus ring is visible: ${name}, ${theme}`, async ({ page }) => {
    await startIn(page, theme);
    await open(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    // Start from the top, wherever filling in the page left the focus.
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.getSelection()?.removeAllRanges(); });
    const stops = await collectFocusStops(page);
    expect(stops.length).toBeGreaterThan(3);
    expect(stops.filter((stop) => !isVisible(stop))).toEqual([]);
  });
}

test("the highlighted option in an open list is visible", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByRole("combobox", { name: "Garden Type *" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-highlighted]")).toBeVisible();
  const stop = await measureRing(page, "[data-highlighted]");
  expect(isVisible(stop)).toBe(true);
});
