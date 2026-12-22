import type { Locator, Page } from "@playwright/test";

/** Opens one story by its id, such as "button--all-looks", without Storybook's own interface. */
export async function openStory(page: Page, id: string): Promise<Locator> {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  const story = page.locator("#storybook-root > .story-surface");
  await story.waitFor();
  await page.evaluate(() => document.fonts.ready);
  return story;
}
