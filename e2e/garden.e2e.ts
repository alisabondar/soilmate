import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function choose(page: Page, triggerName: string, optionName: string) {
  await page.getByRole("combobox", { name: triggerName }).click();
  await page.getByRole("option", { name: optionName, exact: true }).click();
}

/** Walks the three planner steps for one 8 × 4 ft sunny raised bed of vegetables. */
async function planGarden(page: Page, experience = "First garden") {
  await page.goto("/planner");
  await expect(page.getByText("Step 1 of 3")).toBeVisible();

  await page.getByLabel("ZIP Code *").fill("80205");
  await choose(page, "Garden Type *", "Raised beds");
  await page.locator(".experience-option", { hasText: experience }).click();
  await page.getByRole("button", { name: "Next: Your space" }).click();

  await expect(page.getByText("Step 2 of 3")).toBeVisible();
  await page.getByLabel("Width (feet) *").first().fill("8");
  await page.getByLabel("Length (feet) *").first().fill("4");
  await choose(page, "Sun exposure *", "Full sun (6+ hours)");
  await expect(page.getByRole("img", { name: /Preview: .*8 by 4 feet/ })).toBeVisible();
  await page.getByRole("button", { name: "Next: What to grow" }).click();

  await expect(page.getByText("Step 3 of 3")).toBeVisible();
  await page.getByRole("checkbox", { name: "Vegetables" }).click();
  await page.getByRole("button", { name: "Generate My Garden" }).click();

  await expect(page).toHaveURL(/\/planner\/result/);
  await expect(page.locator("#album-headline")).toBeVisible();
}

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
  await expect(page.getByRole("heading", { name: "Your garden" })).toBeVisible();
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
  const helper = page.locator(".garden-helper");
  await expect(helper.locator("[inert]")).toHaveCount(0);
  await helper.getByRole("textbox").fill("How many plants are in my garden?");
  await helper.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(helper.locator(".garden-chat-message.assistant")).toHaveCount(1);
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
  const trigger = page.locator(".plant-group-table tbody .ui-select-trigger").first();
  await trigger.click();
  // The second option is the first alternative (the first is the current plant).
  const option = page.locator(".ui-select-item").nth(1);
  const newName = (await option.locator("span").first().textContent())?.trim() ?? "";
  expect(newName).not.toBe("");
  await option.click();
  await expect(trigger).toContainText(newName);
  await expect(page.locator(`.diorama-patch[aria-label^="${newName},"]`).first()).toBeVisible();
  await page.getByRole("button", { name: "Layout" }).click();
  await expect(page.locator(`.zone-card[aria-label^="${newName}:"]`).first()).toBeVisible();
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
  const bubble = page.locator(".rosie-says .rosie-bubble");
  await expect(rosie).toHaveAttribute("src", "/rosie/curious.svg");
  await expect(bubble).toContainText("Hi, I'm Rosie!");

  await choose(page, "Garden Type *", "Raised beds");
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await expect(bubble).toHaveText("Hmm, a few answers need a look.");
  await expect(rosie).toHaveAttribute("src", "/rosie/oops.svg");

  await page.getByLabel("ZIP Code *").fill("80205");
  await expect(rosie).toHaveAttribute("src", "/rosie/curious.svg");
});

test("the first save says where albums live, once", async ({ page }) => {
  await planGarden(page);
  const saved = page.locator("p.album-saved");
  await expect(saved).toContainText("Saved to your albums. They live in this browser only");
  await expect(saved.getByRole("button", { name: "Download backup" })).toBeVisible();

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

test("Tab completes a chat question", async ({ page }) => {
  await planGarden(page);
  const input = page.locator("#garden-chat-input");
  await input.fill("how far");
  await expect(page.locator(".garden-chat-ghost")).toBeVisible();
  await input.press("Tab");
  await expect(input).toHaveValue(/^how far apart should I plant the .+\?$/);
});

test("no 'saved' note when the browser won't store the album", async ({ page }) => {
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
  await expect(page.locator("p.album-saved")).toHaveCount(0);
});

test("sample gardens float without a lawn, and tabs name the beds instead of a label", async ({ page }) => {
  await page.goto("/");
  const stage = page.locator(".diorama-stage").first();
  await expect(stage.locator(".diorama-bed-top").first()).toBeVisible();
  await expect(page.locator(".diorama-lawn")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /Bed 1/ })).toBeVisible();
  await expect(stage.locator(".diorama-bed-name")).toHaveCount(0);
});
