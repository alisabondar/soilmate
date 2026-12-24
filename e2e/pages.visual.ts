import { expect, test, type Page } from "@playwright/test";
import { openPlannerStep, openResults } from "./helpers";
import { STATES } from "./states";

const SIZES = {
  desktop: { width: 1280, height: 900 },
  phone: { width: 390, height: 844 },
};

/** The mouse stays where it last clicked, where a button may or may not show its hover color. */
async function settle(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
}

async function capture(page: Page, name: string, fullPage = true) {
  await settle(page);
  // The top bar follows the scroll, so a full page taken from further down has it in the middle.
  if (fullPage) await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
});

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport });

    for (const [name, open] of Object.entries(STATES)) {
      test(name, async ({ page }) => {
        await open(page);
        if (name.startsWith("notes-")) {
          await settle(page);
          await expect(page.locator(".notes-tabs")).toHaveScreenshot(`${name}-${size}.png`);
        } else {
          await capture(page, `${name}-${size}`);
        }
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
  });
}

for (const [name, fixture] of [["results-print", "plan"], ["results-busy-print", "busy-plan"]] as const) {
  test(name, async ({ page }) => {
    await page.setViewportSize(SIZES.desktop);
    await openResults(page, fixture);
    // What the browser does when someone prints.
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await page.emulateMedia({ media: "print" });
    await capture(page, name);
  });
}
