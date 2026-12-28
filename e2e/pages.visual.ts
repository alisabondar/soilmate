import { expect, test, type Page } from "@playwright/test";
import { openPlannerStep, openResults, startIn, THEMES } from "./helpers";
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

/**
 * The top bar follows the scroll, so a full page taken from further down has it in the middle. The planner
 * glides to each new step, which can start after a jump to the top: keep jumping until the page stays there.
 */
async function holdAtTop(page: Page) {
  await page.evaluate(async () => {
    for (let still = 0; still < 15; still += 1) {
      if (window.scrollY !== 0) still = 0;
      window.scrollTo({ top: 0, behavior: "instant" });
      await new Promise(requestAnimationFrame);
    }
  });
}

async function capture(page: Page, name: string, fullPage = true) {
  await settle(page);
  if (fullPage) await holdAtTop(page);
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

    // Night garden changes only colors, so a few pages cover it. Every page gets the accessibility checks in both themes.
    for (const name of ["home", "planner-1", "planner-two-beds", "loading", "results", "results-busy", "albums"]) {
      test(`${name} at night`, async ({ page }) => {
        await startIn(page, "night");
        await STATES[name](page);
        await capture(page, `${name}-night-${size}`);
      });
    }

    // Clicking through loads the stylesheets in a different order from opening the page directly.
    test("planner opened from the home page", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("link", { name: "Start planning" }).first().click();
      await expect(page.getByText("Step 1 of 3")).toBeVisible();
      await capture(page, `planner-1-from-home-${size}`);
    });

    for (const theme of THEMES) {
      test(`planner with a dropdown open, ${theme}`, async ({ page }) => {
        await startIn(page, theme);
        await openPlannerStep(page, 1);
        await page.getByRole("combobox", { name: "Garden Type *" }).click();
        await expect(page.getByRole("option").first()).toBeVisible();
        await capture(page, `planner-select-open-${theme === "night" ? "night-" : ""}${size}`, false);
      });
    }
  });
}

// Both themes share one picture: paper is always Day.
for (const theme of THEMES) for (const [name, fixture] of [["results-print", "plan"], ["results-busy-print", "busy-plan"]] as const) {
  test(`${name}, ${theme}`, async ({ page }) => {
    await startIn(page, theme);
    await page.setViewportSize(SIZES.desktop);
    await openResults(page, fixture);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    // What the browser does when someone prints.
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await page.emulateMedia({ media: "print" });
    await capture(page, name);
  });
}
