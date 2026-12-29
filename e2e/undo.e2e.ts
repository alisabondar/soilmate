import { expect, test, type Page } from "@playwright/test";
import { openResults, planGarden } from "./helpers";

const toolbar = (page: Page) => page.getByRole("toolbar", { name: "Plan actions" });
const shuffle = (page: Page) => toolbar(page).getByRole("button", { name: "Shuffle", exact: true });
const undo = (page: Page) => toolbar(page).getByRole("button", { name: /^Undo/ });
const besideGarden = (page: Page) => page.locator(".garden-hint").getByRole("button", { name: /^Undo/ });
const cards = (page: Page) => page.locator(".album-card-name").allTextContents();

async function swapFirstPlant(page: Page) {
  await page.getByText("Edit plant groups").click();
  await page.locator(".plant-group-table tbody").getByRole("combobox").first().click();
  await page.getByRole("option").nth(1).click();
}

test("shuffles are undone one by one, back to the garden you had", async ({ page }) => {
  await openResults(page);
  const first = await cards(page);
  await expect(undo(page)).toHaveCount(0);
  await shuffle(page).click();
  await expect.poll(() => cards(page)).not.toEqual(first);
  const second = await cards(page);
  await shuffle(page).click();
  await expect.poll(() => cards(page)).not.toEqual(second);

  await expect(undo(page)).toHaveText("Undo shuffle");
  await undo(page).click();
  await expect.poll(() => cards(page)).toEqual(second);
  await expect(page.locator(".progress-toasts").getByText("Shuffle undone")).toBeVisible();
  await undo(page).press("Enter");
  await expect.poll(() => cards(page)).toEqual(first);
  await expect(undo(page)).toHaveCount(0);
  // Beside Shuffle, not on it: one more Enter must not shuffle again.
  await expect(toolbar(page)).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await cards(page)).toEqual(first);
  await page.keyboard.press("Tab");
  await expect(shuffle(page)).toBeFocused();
});

test("a swapped plant comes back, from the button beside the garden", async ({ page }) => {
  await openResults(page);
  const before = await cards(page);
  await swapFirstPlant(page);
  await expect.poll(() => cards(page)).not.toEqual(before);
  await page.locator(".album-card", { hasText: "Basil" }).getByRole("button", { name: "Planted", exact: true }).click();
  await expect(besideGarden(page)).toHaveText("Undo swap");
  await besideGarden(page).press("Enter");
  await expect.poll(() => cards(page)).toEqual(before);
  // The stamp came after the swap, and isn't part of it.
  await expect(page.locator(".album-card", { hasText: "Basil" }).getByRole("button", { pressed: true })).toHaveText("Planted");
  await expect(besideGarden(page)).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Season" })).toBeFocused();
});

test("patches dragged onto each other go back", async ({ page }) => {
  await openResults(page);
  await page.getByRole("radio", { name: "Layout" }).click();
  const patches = () => page.locator(".zone-card").evaluateAll((all) => all.map((patch) => `${patch.getAttribute("aria-label")} ${patch.getAttribute("style")}`));
  const before = await patches();
  await page.locator('.zone-card[aria-label^="Tomato"]').dragTo(page.locator('.zone-card[aria-label^="Basil"]'));
  await expect.poll(patches).not.toEqual(before);
  await besideGarden(page).click();
  await expect.poll(patches).toEqual(before);
});

test("a typed quantity and the amounts switch can be undone too", async ({ page }) => {
  await openResults(page);
  await page.getByText("Edit plant groups").click();
  const quantity = page.getByRole("spinbutton", { name: "Basil plants" });
  await quantity.fill("4");
  await quantity.press("Enter");
  await page.getByRole("radio", { name: "Ambitious" }).click();
  await expect(undo(page)).toHaveText("Undo change");
  await undo(page).click();
  await expect(page.getByRole("radio", { name: "Starter" })).toBeChecked();
  await expect(quantity).toHaveValue("4");
  await undo(page).click();
  await expect(quantity).toHaveValue("2");
});

test("undoing a swap from the chat lets you make it again", async ({ page }) => {
  await openResults(page, "busy-plan");
  const chat = page.getByRole("log", { name: "Garden chat messages" });
  await chat.getByRole("button", { name: "Swap Tomato → Pole Bean" }).click();
  await expect(chat.getByRole("button", { name: "Swapped Tomato → Pole Bean" })).toBeDisabled();
  await undo(page).click();
  await expect(chat.getByRole("button", { name: "Swap Tomato → Pole Bean" })).toBeEnabled();
  await expect(chat.getByRole("button", { name: "Swapped Cucumber → Radish" })).toBeDisabled();
});

test("what was undone is what's saved", async ({ page }) => {
  await planGarden(page);
  const before = await cards(page);
  await shuffle(page).click();
  await expect.poll(() => cards(page)).not.toEqual(before);
  await undo(page).click();
  await expect.poll(() => cards(page)).toEqual(before);
  await page.reload();
  await expect.poll(() => cards(page)).toEqual(before);
  await expect(undo(page)).toHaveCount(0);
});

test("another tab's change to the garden is never undone here", async ({ page, context }) => {
  await planGarden(page);
  await shuffle(page).click();
  await expect(undo(page)).toBeVisible();
  const other = await context.newPage();
  await other.goto("/albums");
  await other.locator(".album-shelf-open").click();
  await other.locator(".album-card").first().getByRole("button", { name: "Planted", exact: true }).click();
  // A stamp leaves the plants as they were.
  await expect(page.locator(".album-card").getByRole("button", { pressed: true })).toHaveCount(1);
  await expect(undo(page)).toBeVisible();
  await shuffle(other).click();
  await expect(undo(page)).toHaveCount(0);
});

test("pressing Undo in a tab that missed another tab's change shows that change instead", async ({ page, context }) => {
  // Phones freeze background tabs, so a tab may never hear that the garden changed.
  await page.addInitScript(() => {
    for (const type of ["storage", "pageshow", "visibilitychange"]) {
      window.addEventListener(type, (event) => event.stopImmediatePropagation(), true);
    }
  });
  await planGarden(page);
  await shuffle(page).click();
  const other = await context.newPage();
  await other.goto("/albums");
  await other.locator(".album-shelf-open").click();
  await shuffle(other).click();
  await expect(undo(other)).toBeVisible();
  const theirs = await cards(other);
  await undo(page).click();
  await expect.poll(() => cards(page)).toEqual(theirs);
  await expect(page.locator(".progress-toasts").getByText("This garden was changed in another tab.")).toBeVisible();
  await expect(undo(page)).toHaveCount(0);
  await other.reload();
  expect(await cards(other)).toEqual(theirs);
});

test("a number still being typed is the first thing undone", async ({ page }) => {
  await openResults(page);
  await page.getByText("Edit plant groups").click();
  await shuffle(page).click();
  const quantity = page.locator(".plant-group-table tbody tr").first().getByRole("spinbutton").first();
  const before = await quantity.inputValue();
  await quantity.fill("7");
  await undo(page).click();
  await expect(quantity).toHaveValue(before);
  await expect(undo(page)).toHaveText("Undo shuffle");
});

for (const [size, viewport] of Object.entries({
  desktop: { width: 1280, height: 900 },
  "small laptop": { width: 1000, height: 800 },
  "large tablet": { width: 820, height: 1180 },
  tablet: { width: 768, height: 1024 },
  "large phone": { width: 640, height: 900 },
  phone: { width: 390, height: 844 },
})) {
  test(`Undo never takes Shuffle's place under the pointer, ${size}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openResults(page);
    // Its place in the layout: a pressed button is still springing back.
    const places = () => shuffle(page).evaluate((button: HTMLElement) => [button.offsetLeft, button.offsetTop, button.parentElement!.offsetHeight]);
    const before = await places();
    await shuffle(page).click();
    await expect(undo(page)).toBeVisible();
    expect(await places()).toEqual(before);
  });
}
