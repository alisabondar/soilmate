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

test("a single plant is never called \"1 plants\"", async ({ page }) => {
  await openResults(page, "busy-plan");
  await expect(page.locator(".album-card", { hasText: "Tomato" })).toContainText("1 plant —");
  await expect(page.getByRole("button", { name: /^Tomato, 1 plant, / })).toHaveCount(1);
  // Everything there is to read, folded away or only read aloud.
  const words = await page.evaluate(() =>
    [document.body.textContent, ...[...document.querySelectorAll("[aria-label]")].map((element) => element.getAttribute("aria-label"))].join("\n"));
  expect(words.match(/\b1 (plants|seeds|starts|packets|beds|quests|days)\b/g)).toBeNull();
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

const bedTab = (page: Page, name: string) => page.getByRole("tablist", { name: "Beds" }).getByRole("tab", { name });

test("arrow keys, Home and End move between beds", async ({ page }) => {
  await openResults(page);
  await bedTab(page, "Bed 1").focus();
  for (const [key, bed] of [["ArrowRight", "Bed 2"], ["ArrowRight", "Bed 1"], ["End", "Bed 2"], ["Home", "Bed 1"], ["ArrowLeft", "Bed 2"]]) {
    await page.keyboard.press(key);
    await expect(bedTab(page, bed), key).toBeFocused();
    await expect(bedTab(page, bed), key).toHaveAttribute("aria-selected", "true");
  }
  // Bed 2 has the lettuce.
  await expect(page.getByRole("button", { name: /^Leaf Lettuce, / })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Tomato, / })).toHaveCount(0);
});

test("only the open bed is drawn and printed", async ({ page }) => {
  await openResults(page);
  const garden = page.getByRole("tabpanel", { name: /^Bed 1/ });
  await expect(garden.getByRole("group", { name: /^Garden in Jun/ })).toBeVisible();
  await expect(page.locator(".diorama-stage")).toHaveCount(1);
  await bedTab(page, "Bed 2").click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".diorama-stage")).toHaveCount(1);
  await expect(page.getByRole("tabpanel", { name: /^Bed 2/ })).toBeVisible();
  await expect(page.getByRole("tab").filter({ visible: true })).toHaveCount(0);
});

test("Season and Layout switch from the keyboard", async ({ page }) => {
  await openResults(page);
  const season = page.getByRole("radio", { name: "Season" });
  const layout = page.getByRole("radio", { name: "Layout" });
  await season.focus();
  await page.keyboard.press("ArrowRight", { delay: 50 });
  await expect(layout).toBeChecked();
  await expect(layout).toBeFocused();
  await expect(page.getByText("All beds")).toBeVisible();
  await page.keyboard.press("ArrowLeft", { delay: 50 });
  await expect(season).toBeChecked();
  await expect(season).toBeFocused();
  await expect(bedTab(page, "Bed 1")).toBeVisible();
});

test("a patch of garden is named by what it shows", async ({ page }) => {
  await openResults(page);
  await page.getByRole("radio", { name: "Layout" }).click();
  const patch = page.getByRole("button", { name: "Tomato ×1 14 sq ft. Open its guide.", exact: true });
  await expect(patch).toHaveText(/Tomato ×1\s*14 sq ft/);
});

test("Esc undoes a number being typed, Enter keeps it", async ({ page }) => {
  await openResults(page);
  await page.getByText("Edit plant groups").click();
  const quantity = page.getByRole("spinbutton", { name: "Basil plants" });
  await expect(quantity).toHaveValue("2");
  await quantity.fill("7");
  await quantity.press("Escape");
  await expect(quantity).toHaveValue("2");
  await quantity.fill("7");
  await quantity.press("Enter");
  await expect(quantity).toHaveValue("7");
  await expect(quantity).not.toBeFocused();
  await expect(page.getByRole("button", { name: /^Basil, 7 plants/ })).toBeVisible();
});

test("every bed's tab is in view when there's room for it", async ({ page }) => {
  await seedPlan(page);
  await page.addInitScript(() => {
    const result = JSON.parse(sessionStorage.getItem("soilmate_planner_result") ?? "{}");
    const [bed] = result.plan.layout.beds;
    result.plan.layout.beds = [1, 2, 3, 4].map((number) => ({ ...bed, id: number === 1 ? bed.id : `section-${number}`, name: `Section ${number}`, x: bed.x + (number - 1) * (bed.width + 2) }));
    result.plan.layout.plants = result.plan.layout.plants.filter((plant: { bedId: string }) => plant.bedId === bed.id);
    sessionStorage.setItem("soilmate_planner_result", JSON.stringify(result));
    localStorage.removeItem("soilmate_albums");
  });
  await page.goto("/planner/result");
  const tabs = page.getByRole("tablist", { name: "Beds" });
  await expect(tabs.getByRole("tab")).toHaveCount(4);
  for (const width of [760, 860, 940, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await tabs.evaluate((list) => list.scrollWidth - list.clientWidth), `${width}px`).toBeLessThanOrEqual(0);
  }
});

// Chrome mixes up two sizes when one is the other after font-size-adjust. See packages/ui/src/tokens/tokens.test.ts.
test("text is drawn at its own size", async ({ page }) => {
  await openResults(page, "busy-plan");
  const widths = await page.evaluate(() => [12, 13.6, 16].map((size) => {
    const text = document.createElement("span");
    text.textContent = "Tomatoes";
    text.style.cssText = `position: absolute; font-size: ${size}px`;
    document.body.append(text);
    const width = text.getBoundingClientRect().width / size;
    text.remove();
    return width;
  }));
  // Linux rounds each letter to whole pixels, which is worth 6% here. The mix-up is 22%.
  expect(Math.max(...widths) / Math.min(...widths), widths.join(", ")).toBeLessThan(1.12);
});

const NOTES = ["Shopping list", "Neighbors", "Tips", "Crop rotation"];

test("all four notes tabs are in view on a phone, and arrow keys move between them", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openResults(page);
  const tabs = page.getByRole("tablist", { name: "Garden notes" }).getByRole("tab");
  await expect(tabs).toHaveText(NOTES);
  for (const tab of await tabs.all()) {
    const { x, width } = (await tab.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
  }
  await tabs.first().focus();
  await page.keyboard.press("End");
  await expect(tabs.last()).toBeFocused();
  await expect(page.getByRole("button", { name: "Save this season" })).toBeVisible();
});

test("every notes panel prints, and no button does", async ({ page }) => {
  await openResults(page, "busy-plan");
  await page.emulateMedia({ media: "print" });
  for (const name of ["Shopping list", "Neighbor check", "Tips for this garden", "Crop rotation"]) {
    await expect(page.getByRole("heading", { name, exact: true }), name).toBeVisible();
  }
  // Quests keep their tick boxes on paper; everything else that can be pressed stays off it.
  await expect(page.locator("main button:not([role=checkbox]), main input, main a").filter({ visible: true })).toHaveCount(0);
  // The notes line up with the album above them.
  const left = (selector: string) => page.locator(selector).first().evaluate((item) => Math.round(item.getBoundingClientRect().left));
  expect(await left(".notes-tabs")).toBe(await left(".album-binder"));
});

test("the grey completion lines up with what's typed", async ({ page }) => {
  await openResults(page);
  const input = page.getByLabel("Ask a question about your garden");
  await input.fill("how far");
  const ghost = page.locator(".garden-chat-ghost");
  await expect(ghost).toBeVisible();
  // Measured together, because typing can scroll the page.
  const { typed, grey } = await input.evaluate((box) => {
    const measure = (item: Element, inset: number) => {
      const { left, top, height } = item.getBoundingClientRect();
      const { fontSize, fontSizeAdjust } = getComputedStyle(item);
      return { left: left + inset, middle: top + height / 2, size: fontSize, adjust: fontSizeAdjust };
    };
    const style = getComputedStyle(box);
    return {
      typed: measure(box, parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)),
      grey: measure(document.querySelector(".garden-chat-ghost > span")!, 0),
    };
  });
  expect(Math.abs(grey.left - typed.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(grey.middle - typed.middle)).toBeLessThanOrEqual(1);
  expect([grey.size, grey.adjust]).toEqual([typed.size, typed.adjust]);
});

test("a swap in chat can be applied once", async ({ page }) => {
  await openResults(page, "busy-plan");
  const chat = page.getByRole("log", { name: "Garden chat messages" });
  await chat.getByRole("button", { name: "Swap Tomato → Pole Bean" }).click();
  await expect(chat.getByRole("button", { name: "Swapped Tomato → Pole Bean" })).toBeDisabled();
  await expect(page.locator(".album-card", { hasText: "Pole Bean" })).toHaveCount(1);
  await expect(page.locator(".album-card", { hasText: "Tomato" })).toHaveCount(0);
});

test("buttons in the notes and the chat are the design system's", async ({ page }) => {
  await openResults(page, "busy-plan");
  await page.getByRole("tab", { name: "Crop rotation" }).click();
  for (const [name, corner] of [["Save this season", "10px"], ["Remove Spring 2025 season", "6px"], ["Ask", "10px"]]) {
    await expect(page.getByRole("button", { name, exact: true }), name).toHaveCSS("border-top-left-radius", corner);
  }
});

test("the heading can be read when there's no plan", async ({ page }) => {
  await page.goto("/planner/result");
  await expect(page.getByRole("heading", { name: "Garden Blueprint" })).toHaveCSS("color", "rgb(255, 248, 232)");
  await expect(page.getByText("Example garden")).toHaveCSS("color", "rgb(255, 248, 232)");
});
