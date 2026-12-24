import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { choose, planGarden, seedPlan } from "./helpers";

/** Plant names in the "Edit plant groups" table, top to bottom. */
const groupNames = (page: Page) => page.locator(".plant-group-table tbody tr").evaluateAll((rows) =>
  rows.map((row) => row.querySelector("th")?.textContent?.trim()),
);

/** Plant quantities in the "Edit plant groups" table, top to bottom. */
const groupQuantities = (page: Page) => page.locator(".plant-group-table tbody tr").evaluateAll((rows) =>
  rows.map((row) => Number((row.querySelector("td input") as HTMLInputElement | null)?.value)),
);

test("the three planner steps produce a starter plan", async ({ page }) => {
  await planGarden(page);
  await expect(page.locator("main.look-album")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your garden", exact: true })).toBeVisible();
  await expect(page.locator(".diorama-patch").first()).toBeVisible();
  expect((await groupNames(page)).length).toBeGreaterThanOrEqual(3);
});

test("Shuffle Plants changes the plants", async ({ page }) => {
  await planGarden(page);
  const before = await groupNames(page);
  await page.getByRole("toolbar", { name: "Plan actions" }).getByRole("button", { name: "Shuffle" }).click();
  await expect.poll(() => groupNames(page)).not.toEqual(before);
});

test("the garden helper answers a plan question without AI", async ({ page }) => {
  await planGarden(page);
  const helper = page.locator(".garden-chat-section");
  await expect(helper.locator("[inert]")).toHaveCount(0);
  await helper.getByRole("textbox").fill("How many plants are in my garden?");
  await helper.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(helper.locator(".garden-chat-message.is-assistant")).toHaveCount(1);
});

test("Add to calendar downloads an .ics file", async ({ page }) => {
  await planGarden(page);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add to calendar" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("soilmate-planting-calendar.ics");
  const contents = await readFile(await download.path(), "utf8");
  expect(contents.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
  expect(contents).toContain("BEGIN:VEVENT");
});

test("the albums page lists saved gardens and downloads a backup", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));
  await planGarden(page);
  await page.goto("/albums");
  const card = page.locator(".album-shelf-item");
  await expect(card).toHaveCount(1);
  // Each card says what's in it, not just when it was saved.
  await expect(card.locator(".album-shelf-meta")).toContainText("80205");
  await expect(card.locator(".album-shelf-kinds")).toContainText("Vegetables");
  await expect(page.getByLabel("Backup file to restore")).toHaveCount(0);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^soilmate-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(Object.keys(backup.data)).toContain("soilmate_albums");
  expect(pageErrors).toEqual([]);
});

test("the home page has no albums; the nav links to the albums page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".album-shelf")).toHaveCount(0);
  await page.getByRole("link", { name: /Your albums/ }).click();
  await expect(page).toHaveURL(/\/albums$/);
  await expect(page.locator("section.album-shelf-empty")).toContainText("No albums yet.");
});

// The app was called FloraScape before, and saved everything under "florascape_" keys.
const savedKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort());

test("albums and levels saved under the old FloraScape keys carry over", async ({ page }) => {
  await planGarden(page);
  await page.goto("/albums");
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  const before = await savedKeys(page);
  expect(before).toEqual(expect.arrayContaining(["soilmate_albums", "soilmate_progress"]));

  // Move everything back to the old names, as a returning visitor's browser has it.
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      localStorage.setItem(key.replace(/^soilmate_/, "florascape_"), localStorage.getItem(key) ?? "");
      if (key.startsWith("soilmate_")) localStorage.removeItem(key);
    }
  });
  expect((await savedKeys(page)).every((key) => key.startsWith("florascape_"))).toBe(true);

  await page.reload();
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  expect(await savedKeys(page)).toEqual(before);
});

test("the album's bed editor swaps a plant and both garden views follow", async ({ page }) => {
  await planGarden(page);
  await expect(page.locator("h1")).toHaveCount(1);
  // The editor starts folded under its heading.
  await page.getByText("Edit plant groups").click();
  const trigger = page.locator(".plant-group-table tbody").getByRole("combobox").first();
  await trigger.click();
  // The second option is the first alternative (the first is the current plant).
  const option = page.getByRole("option").nth(1);
  const newName = (await option.locator("span").first().textContent())?.trim() ?? "";
  expect(newName).not.toBe("");
  await option.click();
  await expect(trigger).toContainText(newName);
  await expect(page.locator(`.diorama-patch[aria-label^="${newName},"]`).first()).toBeVisible();
  await page.getByRole("radio", { name: "Layout" }).click();
  await expect(page.locator(`.zone-card[aria-label^="${newName} ×"]`).first()).toBeVisible();
  await expect(page.getByText("Edit plant groups")).toBeVisible();
});

test("the header logo is the SoilMate wordmark; Rosie peeks over the example garden", async ({ page }) => {
  await page.goto("/");
  const logo = page.getByRole("link", { name: "SoilMate home" });
  await expect(logo).toHaveText("SoilMate");
  await expect(logo.locator("img")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Collect a garden that fits your space and climate.");
  await expect(page.locator('.home-rosie-peek img[src="/rosie/hello.svg"]')).toBeVisible();
});

test("Rosie guides the planner and says oops until the answers are fixed", async ({ page }) => {
  await page.goto("/planner");
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  const rosie = page.locator(".rosie-says img.rosie");
  const bubble = page.locator(".rosie-says p");
  await expect(rosie).toHaveAttribute("src", "/rosie/curious.svg");
  await expect(bubble).toContainText("Hi, I'm Rosie!");

  await choose(page, "Garden Type *", "Raised beds");
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await expect(bubble).toHaveText("Hmm, a few answers need a look.");
  await expect(rosie).toHaveAttribute("src", "/rosie/oops.svg");

  await page.getByLabel("ZIP Code *").fill("80205");
  await expect(rosie).toHaveAttribute("src", "/rosie/curious.svg");
});

test("the first save shows a quiet saved pop-up, once", async ({ page }) => {
  await planGarden(page);
  const saved = page.locator(".progress-toasts").getByText("Saved to your albums");
  await expect(saved).toBeVisible();

  await page.reload();
  await expect(page.locator("#album-headline")).toBeVisible();
  await expect(saved).toHaveCount(0);
});

test("experience sets Starter or Ambitious amounts, and the switch changes them", async ({ page }) => {
  await planGarden(page, "First garden");
  const starter = page.getByRole("radio", { name: "Starter" });
  const ambitious = page.getByRole("radio", { name: "Ambitious" });
  await expect(starter).toHaveAttribute("aria-checked", "true");
  await page.getByText("Edit plant groups").click();
  const starterAmounts = await groupQuantities(page);

  await ambitious.click();
  await expect(ambitious).toHaveAttribute("aria-checked", "true");
  await expect.poll(async () => (await groupQuantities(page)).reduce((a, b) => a + b, 0))
    .toBeGreaterThan(starterAmounts.reduce((a, b) => a + b, 0));

  await planGarden(page, "Going big this year");
  await expect(page.getByRole("radio", { name: "Ambitious" })).toHaveAttribute("aria-checked", "true");
});

test("the plant table edits quantity and room", async ({ page }) => {
  await planGarden(page);
  await page.getByText("Edit plant groups").click();
  const quantity = page.locator(".plant-group-table tbody tr").first().locator("input").first();
  await quantity.fill("3");
  await quantity.press("Enter");
  await expect.poll(async () => (await groupQuantities(page))[0]).toBe(3);

  const room = page.locator(".plant-group-table tbody tr").first().locator("input").nth(1);
  const before = await room.inputValue();
  await room.fill(String(Number(before) + 4));
  await room.press("Enter");
  await expect(room).not.toHaveValue(before);
});

test("on a phone, each plant group is a card with its own labels, and still a table to screen readers", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await planGarden(page);
  await page.getByText("Edit plant groups").click();
  const table = page.getByRole("table", { name: "Plant groups" });
  await expect(table.getByRole("columnheader")).toHaveText(["Area", "Plant", "Quantity", "Spacing", "Room"]);
  const groups = await groupNames(page);
  // The headings, each group, and the row that adds one.
  await expect(table.getByRole("row")).toHaveCount(groups.length + 2);
  await expect(table.getByRole("rowheader")).toHaveCount(groups.length);

  const labels = await table.getByRole("row").nth(1).getByRole("cell").evaluateAll((cells) =>
    cells.map((cell) => getComputedStyle(cell, "::before").content));
  expect(labels.join(" ")).toMatch(/Quantity.*Spacing.*Room/);

  const add = page.getByRole("button", { name: "+ Add group" });
  await add.scrollIntoViewIfNeeded();
  const button = (await add.boundingBox())!;
  expect(button.x).toBeGreaterThanOrEqual(0);
  expect(button.x + button.width).toBeLessThanOrEqual(390);
  // One more of the first plant, which is already in the bed.
  const total = async () => (await groupQuantities(page)).reduce((sum, quantity) => sum + quantity, 0);
  const before = await total();
  await add.click();
  await expect.poll(total).toBe(before + 1);
});

test("Tab completes a chat question", async ({ page }) => {
  await planGarden(page);
  const input = page.locator("#garden-chat-input");
  await input.fill("how far");
  await expect(page.locator(".garden-chat-ghost")).toBeVisible();
  await input.press("Tab");
  await expect(input).toHaveValue(/^how far apart should I plant the .+\?$/);
});

test("says so when the browser won't store the album", async ({ page }) => {
  // Storage full or blocked: every write of the albums fails.
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    (window as unknown as { albumWrites: number }).albumWrites = 0;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "soilmate_albums") {
        (window as unknown as { albumWrites: number }).albumWrites += 1;
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      }
      return setItem.call(this, key, value);
    };
  });
  await planGarden(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { albumWrites: number }).albumWrites)).toBeGreaterThan(0);
  await expect(page.locator("#album-headline")).toBeVisible();
  const popUps = page.locator(".progress-toasts");
  await expect(popUps.getByText("Saved to your albums")).toHaveCount(0);
  await expect(popUps.getByText(/This garden couldn't be saved/)).toBeVisible();
});

test("sample gardens float without a lawn, and tabs name the beds instead of a label", async ({ page }) => {
  await page.goto("/");
  const stage = page.locator(".diorama-stage").first();
  await expect(stage.locator(".diorama-bed-top").first()).toBeVisible();
  await expect(page.locator(".diorama-lawn")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /Bed 1/ })).toBeVisible();
  await expect(stage.locator(".diorama-bed-name")).toHaveCount(0);
});

const stampButton = (page: Page, card: number, name: string) =>
  page.locator(".album-card").nth(card).getByRole("button", { name, exact: true });
const pressedStamps = (page: Page) => page.locator('.album-stamp[aria-pressed="true"]');
const doneQuests = (page: Page) => page.locator('.album-quests [role="checkbox"][aria-checked="true"]');
const xp = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("soilmate_progress") ?? "{}").xp as number);

test("stamps, quests and XP survive swapping a plant", async ({ page }) => {
  await planGarden(page);
  const beforeStamps = await page.evaluate(() => sessionStorage.getItem("soilmate_planner_result") ?? "");
  const cards = await page.locator(".album-card").count();
  for (let index = 0; index < cards; index += 1) await stampButton(page, index, "Planted").click();
  const quests = page.locator(".album-quests").getByRole("checkbox");
  for (let index = 0; index < cards; index += 1) await quests.nth(index).check();

  // Swap the first plant: only its own card starts over.
  await page.locator(".album-dash details").evaluateAll((all) => all.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
  await page.locator(".plant-group-table tbody tr").first().getByRole("combobox").click();
  await page.getByRole("option").nth(1).click();
  await expect(pressedStamps(page)).toHaveCount(cards - 1);
  await expect(doneQuests(page)).toHaveCount(cards - 1);

  // Taking a stamp off and on again pays nothing more, even after the swap.
  const earned = await xp(page);
  const kept = await page.locator(".album-card", { has: pressedStamps(page) }).first().locator(".album-card-name").innerText();
  const keptStamp = page.locator(".album-card", { hasText: kept }).getByRole("button", { name: "Planted", exact: true });
  await keptStamp.click();
  await expect(pressedStamps(page)).toHaveCount(cards - 2);
  await keptStamp.click();
  await expect(pressedStamps(page)).toHaveCount(cards - 1);
  expect(await xp(page)).toBe(earned);

  await page.reload();
  await expect(pressedStamps(page)).toHaveCount(cards - 1);

  // A phone bringing back an old tab still shows the saved stamps.
  await page.evaluate((old) => sessionStorage.setItem("soilmate_planner_result", old), beforeStamps);
  await page.reload();
  await expect(pressedStamps(page)).toHaveCount(cards - 1);
});

test("a garden open in two tabs shows new stamps in both", async ({ page, context }) => {
  await planGarden(page);
  const other = await context.newPage();
  await other.goto("/albums");
  await other.locator(".album-shelf-open").click();
  await stampButton(other, 0, "Planted").click();
  await expect(pressedStamps(page)).toHaveCount(1);
});

test("a tab that missed another tab's stamps keeps them when it saves", async ({ page, context }) => {
  // Phones freeze background tabs, so a tab may never hear that the garden changed.
  await page.addInitScript(() => {
    for (const type of ["storage", "pageshow", "visibilitychange"]) {
      window.addEventListener(type, (event) => event.stopImmediatePropagation(), true);
    }
  });
  await planGarden(page);
  const other = await context.newPage();
  await other.goto("/albums");
  await other.locator(".album-shelf-open").click();
  await stampButton(other, 0, "Planted").click();
  await expect(pressedStamps(other)).toHaveCount(1);
  await expect(pressedStamps(page)).toHaveCount(0);

  await page.getByRole("radio", { name: "Ambitious" }).click();
  await expect(pressedStamps(page)).toHaveCount(1);
  await other.reload();
  await expect(pressedStamps(other)).toHaveCount(1);
});

/** Makes a plan, then rewrites the saved copy, as if it had been made earlier or by an older version. */
async function planGardenThen(page: Page, change: string) {
  await planGarden(page);
  await page.evaluate((body) => {
    const result = JSON.parse(sessionStorage.getItem("soilmate_planner_result") ?? "{}");
    new Function("result", body)(result);
    localStorage.removeItem("soilmate_albums");
    sessionStorage.setItem("soilmate_planner_result", JSON.stringify(result));
  }, change);
}

test("stamps saved before they moved into the garden still show", async ({ page }) => {
  await planGardenThen(page, `
    delete result.stamps; delete result.quests; delete result.progressKey; delete result.updatedAt;
    const names = [...new Set(result.plan.layout.plants.map((plant) => plant.name.toLowerCase()))].sort();
    let hash = 5381;
    for (const letter of names.join("|")) hash = ((hash << 5) + hash + letter.charCodeAt(0)) | 0;
    const key = "soilmate_album_" + (hash >>> 0).toString(36);
    localStorage.setItem(key, JSON.stringify({ [names[0]]: "growing" }));
    localStorage.setItem(key + "_quests", JSON.stringify([names[0]]));
  `);
  await page.reload();
  await expect(pressedStamps(page)).toHaveText(["Growing"]);
  await expect(doneQuests(page)).toHaveCount(1);
});

const DENVER = `{ hardinessZone: "5b", temperatureRange: null, forecast: null,
  frost: { lastSpringFrost: "05-04", firstFallFrost: "10-07", growingSeasonDays: 156, yearsAnalyzed: 5 } }`;

test("a winter plan opened in spring says what to plant now, and warns of tonight's frost", async ({ page }) => {
  await page.route("**/api/climate", (route) => route.fulfill({
    json: { climate: { hardinessZone: "5b", temperatureRange: null, frost: null,
      forecast: { days: [{ date: "2027-05-10", minC: -1, maxC: 12 }], frostDays: ["2027-05-10"], frostWarning: true } } },
  }));
  await planGardenThen(page, `
    result.generatedAt = result.aiGeneratedAt = "2026-12-22T12:00:00.000Z";
    result.climate = ${DENVER};
    result.plan.plantingGuide.forEach((entry) => Object.assign(entry, { whenToPlant: "next_season", timingLabel: "Plant this winter" }));
  `);
  await page.clock.setFixedTime(new Date("2027-05-10T12:00:00"));
  await page.reload();
  await expect(page.locator(".album-when").first()).toBeVisible();
  await expect(page.locator(".album-when", { hasText: "Plant this winter" })).toHaveCount(0);
  await expect(page.locator(".album-stage-title").first()).toHaveText("Plant now");
  await expect(page.locator(".album-frost")).toBeVisible();
});

test("with two albums removed, focus stays on Undo until the last one is back", async ({ page }) => {
  await seedPlan(page, "plan", "busy-plan");
  await page.goto("/albums");
  const titles = page.locator(".album-shelf-title");
  await expect(titles).toHaveCount(2);
  const [first, second] = await titles.allTextContents();
  await page.getByRole("button", { name: `Remove album ${first}` }).click();
  await page.getByRole("button", { name: `Remove album ${second}` }).click();
  const undo = page.getByRole("button", { name: "Undo" });
  await undo.click();
  await expect(titles).toHaveText([second]);
  await expect(undo).toBeFocused();
  await undo.click();
  await expect(titles).toHaveText([first, second]);
  await expect(page.locator(".album-shelf-open", { hasText: first })).toBeFocused();
});

test("the home page's cards stay in day colors", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('#features li[data-surface="day"]')).toHaveCount(6);
  await expect(page.getByRole("list", { name: "Sample plant cards" }).locator('li[data-surface="day"]')).toHaveCount(4);
});

test("a removed album can be put back", async ({ page }) => {
  await planGarden(page);
  await stampButton(page, 0, "Planted").click();
  await page.goto("/albums");
  const albums = page.locator(".album-shelf-item");
  await page.getByRole("button", { name: /^Remove album/ }).click();
  await expect(albums).toHaveCount(0);
  const undo = page.getByRole("button", { name: "Undo" });
  await expect(undo).toBeFocused();
  await undo.click();
  await expect(albums).toHaveCount(1);
  await expect(undo).toHaveCount(0);
  // Undo is gone, so focus goes to what it brought back.
  await expect(page.locator(".album-shelf-open")).toBeFocused();

  await page.locator(".album-shelf-open").click();
  await expect(pressedStamps(page)).toHaveCount(1);
});
