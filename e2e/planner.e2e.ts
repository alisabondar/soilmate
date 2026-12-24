import { expect, test, type Locator } from "@playwright/test";
import { choose, openPlannerStep } from "./helpers";

test("each planner error is read with its field", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByRole("button", { name: "Next: Your space" }).click();
  const zip = page.getByRole("textbox", { name: "ZIP Code *" });
  await expect(zip).toHaveAccessibleDescription("Enter a valid 5-digit ZIP code.");
  await expect(zip).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("combobox", { name: "Garden Type *" })).toHaveAccessibleDescription("Select a garden type.");

  await openPlannerStep(page, 2);
  await page.getByRole("button", { name: "Next: What to grow" }).click();
  await expect(page.getByRole("spinbutton", { name: "Width (feet) *" })).toHaveAccessibleDescription("Raised bed 1 needs a width.");
  await expect(page.getByRole("spinbutton", { name: "Length (feet) *" })).toHaveAccessibleDescription("Raised bed 1 needs a length.");
  await expect(page.getByRole("combobox", { name: "Sun exposure *" })).toHaveAccessibleDescription("Raised bed 1 needs sun exposure.");
});

test("a missing plant choice is read with the group", async ({ page }) => {
  await openPlannerStep(page, 3);
  await page.getByRole("button", { name: "Generate My Garden" }).click();
  await expect(page.getByRole("group", { name: "What would you like to grow? *" })).toHaveAccessibleDescription("Select at least one plant category.");
});

test("the compass error is read with the compass", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByLabel("ZIP Code *").fill("80205");
  await choose(page, "Garden Type *", "In-ground");
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await page.getByRole("button", { name: "Next: What to grow" }).click();
  const compass = page.getByRole("group", { name: "Which side gets the most sun? *" });
  await expect(compass).toHaveAccessibleDescription("Select the sunniest side.");
  await expect(compass.getByRole("button", { name: "South", exact: true })).toBeVisible();
});

test("fixing one field leaves the other errors", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await page.getByLabel("ZIP Code *").fill("80205");
  await expect(page.getByText("Enter a valid 5-digit ZIP code.")).toHaveCount(0);
  await expect(page.getByLabel("ZIP Code *")).not.toHaveAttribute("aria-invalid");
  await expect(page.getByText("Select a garden type.")).toBeVisible();
});

test("a click anywhere on a plant card toggles it once", async ({ page }) => {
  await openPlannerStep(page, 3);
  const box = page.getByRole("checkbox", { name: "Vegetables" });
  const card = page.locator(".plant-card").filter({ has: box });
  const targets: Locator[] = [card.locator(".plant-card-art"), page.getByText("Vegetables", { exact: true }), box];
  for (const target of targets) {
    await target.click();
    await expect(box).toBeChecked();
    await target.click();
    await expect(box).not.toBeChecked();
  }
});

test("each bed is a heading under the page's title", async ({ page }) => {
  await openPlannerStep(page, 2);
  await expect(page.getByRole("heading", { level: 2, name: "Raised bed 1" })).toBeVisible();
});

test("the planner tells screen readers which answers are required", async ({ page }) => {
  await openPlannerStep(page, 1);
  await expect(page.getByLabel("ZIP Code *")).toHaveAttribute("aria-required", "true");
  await expect(page.getByRole("combobox", { name: "Garden Type *" })).toHaveAttribute("aria-required", "true");
});

for (const width of [390, 375, 360, 320]) {
  test(`plant names aren't split mid-word on a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openPlannerStep(page, 3);
    const split = await page.locator(".plant-cards label").evaluateAll((labels) =>
      labels.flatMap((label) => {
        const text = label.firstChild as Text;
        return [...text.data.matchAll(/\S+/g)].filter((word) => {
          const range = document.createRange();
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          // A hyphen is a fair place to break.
          return range.getClientRects().length > word[0].split("-").length;
        }).map((word) => word[0]);
      }));
    expect(split).toEqual([]);
  });
}
