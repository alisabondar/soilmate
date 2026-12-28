import type { Locator, Page } from "@playwright/test";

export const THEMES = ["day", "night"] as const;
export type Theme = (typeof THEMES)[number];

/** Opens one story by its id, such as "button--all-looks", without Storybook's own interface,
 * and waits for it to settle. Storybook's automatic axe run is off, or it would collide with the tests' own. */
export async function openStory(page: Page, id: string, theme: Theme = "day"): Promise<Locator> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=a11y.manual:!true;theme:${theme}`);
  const story = page.locator("#storybook-root > .story-surface");
  await story.waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((animation) => animation.finished));
  });
  return story;
}
