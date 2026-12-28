import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { startIn, THEMES } from "./helpers";
import { STATES } from "./states";

const SIZES = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } };

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport });

    for (const theme of THEMES) {
      for (const [name, open] of Object.entries(STATES)) {
        test(`no accessibility problems: ${name}, ${theme}`, async ({ page }) => {
          await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
          await startIn(page, theme);
          await open(page);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          const { violations } = await new AxeBuilder({ page }).analyze();
          const where = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`).join("\n");
          expect(violations.map(({ id }) => id).sort(), where).toEqual([]);
        });
      }
    }
  });
}

// Surfaces print white, so text that borrows a surface's color would vanish.
for (const name of ["results", "results-busy"]) {
  test(`all text is readable on paper: ${name}`, async ({ page }) => {
    await STATES[name](page);
    await page.emulateMedia({ media: "print" });
    const { violations, incomplete } = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    const pale = violations.flatMap((rule) => rule.nodes);
    // Text in exactly its background's color isn't a failure to axe, only something to look into.
    const invisible = incomplete.flatMap((rule) => rule.nodes).filter((node) => node.any.some((check) => check.data?.messageKey === "equalRatio"));
    expect([...pale, ...invisible].map((node) => node.html.slice(0, 90))).toEqual([]);
  });
}
