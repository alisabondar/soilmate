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

test.describe("Field", () => {
  test("clicking the label focuses the input", async ({ page }) => {
    const story = await openStory(page, "field--default");
    await story.getByText("ZIP Code *").click();
    await expect(story.getByRole("textbox", { name: "ZIP Code *" })).toBeFocused();
  });

  test("a required field says so", async ({ page }) => {
    const story = await openStory(page, "field--default");
    await expect(story.getByRole("textbox")).toHaveAttribute("aria-required", "true");
    await expect(story.getByRole("textbox")).not.toHaveAttribute("aria-invalid");
  });

  test("an error is announced with its field, after the hint", async ({ page }) => {
    const story = await openStory(page, "field--with-error");
    const input = story.getByRole("textbox", { name: "ZIP Code *" });
    await expect(input).toHaveAccessibleDescription("Sets your frost dates. Enter a 5-digit ZIP code");
    await expect(input).toHaveAttribute("aria-invalid", "true");
  });

  test("a text area is labelled too", async ({ page }) => {
    const story = await openStory(page, "field--multi-line");
    await expect(story.getByRole("textbox", { name: "Anything else?" })).toBeVisible();
  });

  test("two fields don't share an id", async ({ page }) => {
    const story = await openStory(page, "field--two-fields");
    await expect(story.getByRole("spinbutton", { name: "Width (feet)" })).toHaveValue("4");
    await expect(story.getByRole("spinbutton", { name: "Length (feet)" })).toHaveValue("8");
  });
});
