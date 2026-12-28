import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { collectFocusStops, isVisible } from "../../../e2e/focus-ring";
import { openStory, THEMES } from "./open-story";

const index = JSON.parse(readFileSync("packages/ui/storybook-static/index.json", "utf8")) as {
  entries: Record<string, { id: string; type: "story" | "docs" }>;
};
const stories = Object.values(index.entries).filter((entry) => entry.type === "story").map((entry) => entry.id);

test("there are stories to check", () => {
  expect(stories.length).toBeGreaterThan(0);
});

for (const id of stories) {
  for (const theme of THEMES) {
    test(`${id}, ${theme}: no accessibility problems`, async ({ page }) => {
      await openStory(page, id, theme);
      const { violations } = await new AxeBuilder({ page })
        .include("#storybook-root")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((rule) => `${rule.id}: ${rule.nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
    });

    test(`${id}, ${theme}: every focus ring is visible`, async ({ page }) => {
      await openStory(page, id, theme);
      const stops = await collectFocusStops(page);
      expect(stops.filter((stop) => !isVisible(stop))).toEqual([]);
    });
  }

  test(`${id}: fits a 320px screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openStory(page, id);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    // Text can also be cut off inside a control, which doesn't widen the page. Rows made to scroll are fine.
    const cutOff = await page.locator("#storybook-root *").evaluateAll((elements) =>
      elements
        .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1 && !/auto|scroll/.test(getComputedStyle(element).overflowX))
        .map((element) => `${element.tagName.toLowerCase()} "${element.textContent?.slice(0, 40)}"`),
    );
    expect(cutOff).toEqual([]);
  });

  test(`${id}: still when motion is reduced`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const story = await openStory(page, id);
    const moving = await story.locator("*").evaluateAll((elements) =>
      elements
        .filter((element) => {
          const { transitionDuration, animationName, animationDuration } = getComputedStyle(element);
          const lasts = (durations: string) => durations.split(",").some((duration) => parseFloat(duration) > 0);
          return lasts(transitionDuration) || (animationName !== "none" && lasts(animationDuration));
        })
        .map((element) => element.outerHTML.slice(0, 80)),
    );
    expect(moving).toEqual([]);
  });

  // Browsers give buttons and fields a font of their own, so each has to ask for the app's.
  test(`${id}: all text is in the app's type`, async ({ page }) => {
    const story = await openStory(page, id);
    const other = await story.locator("*").evaluateAll((elements) =>
      elements
        .filter((element) => element.matches("input, textarea") || [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
        .map((element) => {
          const { fontFamily, fontSizeAdjust, fontWeight } = getComputedStyle(element);
          return `${element.tagName.toLowerCase()}: ${fontFamily.split(",")[0]}, ${fontSizeAdjust}, ${fontWeight}`;
        })
        .filter((type) => !type.endsWith(': "Jersey 15", 0.5, 400')),
    );
    expect([...new Set(other)]).toEqual([]);
  });
}
