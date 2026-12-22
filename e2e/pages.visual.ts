import { expect, test, type Page } from "@playwright/test";
import { openPlannerStep, seedPlan } from "./helpers";

const SIZES = {
  desktop: { width: 1280, height: 900 },
  phone: { width: 390, height: 844 },
};

async function openResults(page: Page) {
  await seedPlan(page);
  await page.goto("/planner/result");
  await expect(page.locator("#album-headline")).toBeVisible();
}

async function capture(page: Page, name: string, fullPage = true) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
});

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport });

    test("home", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator(".diorama-bed-top").first()).toBeVisible();
      await capture(page, `home-${size}`);
    });

    for (const step of [1, 2, 3] as const) {
      test(`planner step ${step}`, async ({ page }) => {
        await openPlannerStep(page, step);
        await capture(page, `planner-${step}-${size}`);
      });
    }

    // Clicking through loads the stylesheets in a different order from opening the page directly.
    test("planner opened from the home page", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: "Start planning" }).first().click();
      await expect(page.getByText("Step 1 of 3")).toBeVisible();
      await capture(page, `planner-1-from-home-${size}`);
    });

    test("planner with a dropdown open", async ({ page }) => {
      await openPlannerStep(page, 1);
      await page.getByRole("combobox", { name: "Garden Type *" }).click();
      await expect(page.getByRole("option").first()).toBeVisible();
      await capture(page, `planner-select-open-${size}`, false);
    });

    test("results", async ({ page }) => {
      await openResults(page);
      await capture(page, `results-${size}`);
    });

    test("results in Layout view", async ({ page }) => {
      await openResults(page);
      await page.getByRole("button", { name: "Layout" }).click();
      await capture(page, `results-layout-${size}`);
    });

    test("albums", async ({ page }) => {
      await seedPlan(page);
      await page.goto("/albums");
      await expect(page.locator(".album-shelf-item")).toHaveCount(1);
      await capture(page, `albums-${size}`);
    });
  });
}

test("printed results", async ({ page }) => {
  await page.setViewportSize(SIZES.desktop);
  await openResults(page);
  // What the browser does when someone prints.
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  await capture(page, "results-print");
});
