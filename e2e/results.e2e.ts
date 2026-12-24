import { expect, test, type Page } from "@playwright/test";
import { openResults, seedPlan } from "./helpers";

// What a quest says depends on the date.
test.beforeEach(({ page }) => page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z")));

test("the plan's buttons are the design system's", async ({ page }) => {
  await openResults(page);
  const controls = page.getByRole("toolbar", { name: "Plan actions" }).locator("a, button");
  await expect(controls).toHaveText(["Shuffle", "Add to calendar", "Print", "Download backup", "Edit inputs"]);
  // The library's look: a 10px corner and at least 32px to press.
  const looks = await controls.evaluateAll((all) => all.map((item) => [getComputedStyle(item).borderTopLeftRadius, (item as HTMLElement).offsetHeight >= 32]));
  expect(looks).toEqual(Array(5).fill(["10px", true]));
});

test("Starter and Ambitious explain themselves, and switch from the keyboard", async ({ page }) => {
  await openResults(page, "busy-plan");
  const starter = page.getByRole("radio", { name: "Starter" });
  const ambitious = page.getByRole("radio", { name: "Ambitious" });
  await expect(starter).toHaveAttribute("title", "A manageable first planting");
  await expect(ambitious).toHaveAttribute("title", "Every bed planted full");
  await starter.focus();
  await page.keyboard.press("ArrowRight", { delay: 50 });
  await expect(ambitious).toBeChecked();
  await expect(ambitious).toBeFocused();
});

test("cards and seed packets keep their day colors", async ({ page }) => {
  await openResults(page);
  for (const drawing of [".album-card", ".album-packet"]) {
    const all = page.locator(drawing);
    expect(await all.count()).toBe(5);
    await expect(page.locator(`${drawing}[data-surface="day"]`)).toHaveCount(5);
  }
});

test("a saved garden opens with its stamps, quests and chat", async ({ page }) => {
  await openResults(page, "busy-plan");
  const stamped = (card: string) => page.locator(".album-card", { hasText: card }).getByRole("button", { pressed: true });
  await expect(stamped("Tomato")).toHaveText(["Planted"]);
  await expect(stamped("Radish")).toHaveText(["Harvested"]);
  await expect(stamped("Pea")).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Plant Tomato" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Plan to plant Pea" })).not.toBeChecked();
  await expect(page.getByText("15 XP left to earn")).toBeVisible();
  await expect(page.locator(".garden-chat-message")).toHaveCount(6);
});

test("stamps and quests work from the keyboard", async ({ page }) => {
  await openResults(page);
  const stamp = page.locator(".album-card").first().getByRole("button", { name: "Growing", exact: true });
  await stamp.focus();
  await page.keyboard.press("Enter");
  await expect(stamp).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect(stamp).toHaveAttribute("aria-pressed", "false");

  const quest = page.getByRole("checkbox", { name: "Plant Tomato" });
  await quest.focus();
  await page.keyboard.press("Space");
  await expect(quest).toBeChecked();
  await expect(page.getByRole("progressbar", { name: "Season quests done" })).toHaveAttribute("aria-valuenow", "20");
  // The words are part of the control.
  await page.getByText("Plant Tomato", { exact: true }).click();
  await expect(quest).not.toBeChecked();
});

/** The plan's five quests, and three more. */
async function openWithEightQuests(page: Page) {
  await seedPlan(page);
  await page.addInitScript(() => {
    const result = JSON.parse(sessionStorage.getItem("soilmate_planner_result") ?? "{}");
    const [first] = result.plan.plantingGuide;
    for (const plantName of ["Carrot", "Beet", "Chard"]) result.plan.plantingGuide.push({ ...first, plantName });
    sessionStorage.setItem("soilmate_planner_result", JSON.stringify(result));
    localStorage.removeItem("soilmate_albums");
  });
  await page.goto("/planner/result");
}

test("a long list of quests unfolds and folds again", async ({ page }) => {
  await openWithEightQuests(page);
  const quests = page.locator(".album-quests").getByRole("checkbox");
  await expect(quests).toHaveCount(6);
  const more = page.getByRole("button", { name: "Show all 8 quests" });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(quests).toHaveCount(8);
  await page.getByRole("button", { name: "Show fewer" }).click();
  await expect(quests).toHaveCount(6);
});
