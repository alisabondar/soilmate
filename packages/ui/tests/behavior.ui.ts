import { expect, test } from "@playwright/test";
import { openStory } from "./open-story";

test.describe("Button", () => {
  test("doesn't submit its form unless asked", async ({ page }) => {
    const story = await openStory(page, "button--in-form");
    await story.getByRole("button", { name: "Back" }).click();
    await expect(story.getByRole("status")).toHaveText("Submitted 0");
    await story.getByRole("button", { name: "Next" }).click();
    await expect(story.getByRole("status")).toHaveText("Submitted 1");
  });

  test("asChild makes one link, with the look and no button", async ({ page }) => {
    const story = await openStory(page, "button--as-link");
    const link = story.getByRole("link", { name: "Start planning" });
    await expect(link).toHaveCSS("min-height", "40px");
    await expect(link).not.toHaveAttribute("type");
    await expect(story.getByRole("button")).toHaveCount(0);
  });

  test("ignores clicks while disabled", async ({ page }) => {
    const story = await openStory(page, "button--disabled");
    await story.getByRole("button", { name: "Planning…" }).click({ force: true });
    await expect(story.getByRole("status")).toHaveText("Pressed 0");
  });

  test("a long label wraps inside its button", async ({ page }) => {
    const story = await openStory(page, "button--long-label");
    const button = story.getByRole("button");
    const { overflow, width } = await button.evaluate((element) => ({
      overflow: element.scrollWidth - element.clientWidth,
      width: element.getBoundingClientRect().width,
    }));
    expect(overflow).toBeLessThanOrEqual(0);
    expect(width).toBeLessThanOrEqual(200);
  });

  test("doesn't lift on hover when motion is reduced", async ({ page }) => {
    const story = await openStory(page, "button--with-icon");
    const button = story.getByRole("button");
    await button.hover();
    await expect(button).not.toHaveCSS("transform", "none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(button).toHaveCSS("transform", "none");
  });
});

test("an icon button is named by its label", async ({ page }) => {
  const story = await openStory(page, "iconbutton--default");
  await expect(story.getByRole("button", { name: "Play the season" })).toHaveCSS("width", "44px");
});
