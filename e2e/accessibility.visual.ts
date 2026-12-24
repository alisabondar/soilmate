import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { STATES } from "./states";

const SIZES = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } };

/**
 * Rules these pages broke before V3. Each goes when its page moves to the design system. A rule that's
 * listed but no longer broken fails too, so the list can only shrink.
 */
const KNOWN: Record<string, string[]> = {
  "home-desktop": ["aria-prohibited-attr", "color-contrast"],
  "planner-2-desktop": ["heading-order"],
  "planner-two-beds-desktop": ["heading-order"],
  "loading-desktop": ["color-contrast"],
  "results-desktop": ["color-contrast", "nested-interactive"],
  "results-layout-desktop": ["label-content-name-mismatch"],
  "results-busy-desktop": ["nested-interactive"],
  "notes-neighbors-desktop": ["nested-interactive"],
  "notes-tips-desktop": ["nested-interactive"],
  "notes-rotation-desktop": ["nested-interactive"],
  "albums-desktop": ["page-has-heading-one"],
  "albums-empty-desktop": ["page-has-heading-one"],
  "albums-removed-desktop": ["page-has-heading-one"],
  "home-phone": ["aria-prohibited-attr"],
  "planner-2-phone": ["heading-order"],
  "planner-two-beds-phone": ["heading-order"],
  "loading-phone": ["color-contrast"],
  "results-phone": ["nested-interactive"],
  "results-layout-phone": ["label-content-name-mismatch"],
  "results-busy-phone": ["nested-interactive"],
  "notes-neighbors-phone": ["nested-interactive"],
  "notes-tips-phone": ["nested-interactive"],
  "notes-rotation-phone": ["nested-interactive"],
  "albums-phone": ["page-has-heading-one"],
  "albums-empty-phone": ["page-has-heading-one"],
  "albums-removed-phone": ["page-has-heading-one"],
};

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport });

    for (const [name, open] of Object.entries(STATES)) {
      test(`no accessibility problems: ${name}`, async ({ page }) => {
        await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
        await open(page);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const where = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`).join("\n");
        expect(violations.map(({ id }) => id).sort(), where).toEqual(KNOWN[`${name}-${size}`] ?? []);
      });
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
