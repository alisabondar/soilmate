import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function choose(page: Page, triggerName: string, optionName: string) {
  await page.getByRole("combobox", { name: triggerName }).click();
  await page.getByRole("option", { name: optionName, exact: true }).click();
}

/** Walks the three planner steps for one 8 × 4 ft sunny raised bed of vegetables. */
async function planGarden(page: Page) {
  await page.goto("/planner");
  await expect(page.getByText("Step 1 of 3")).toBeVisible();

  await page.getByLabel("ZIP Code *").fill("80205");
  await choose(page, "Garden Type *", "Raised beds");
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
  await expect(page.getByText("Starter plan", { exact: true }).first()).toBeVisible();
}

const groupNames = (page: Page) => page.locator(".plant-group-adjustment").evaluateAll((rows) =>
  rows.map((row) => row.querySelector(".ui-select-trigger, strong")?.textContent?.trim()),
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

test("a backup file brings saved albums back", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));
  await planGarden(page);
  await page.goto("/");
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^soilmate-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(Object.keys(backup.data)).toContain("soilmate_albums");

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator(".album-shelf-item")).toHaveCount(0);

  await page.getByLabel("Backup file to restore").setInputFiles(await download.path());
  await expect(page.getByRole("status").filter({ hasText: "Backup restored" })).toBeVisible();
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  expect(pageErrors).toEqual([]);
});

// The app was called FloraScape before, and saved everything under "florascape_" keys.
const savedKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort());

test("albums and levels saved under the old FloraScape keys carry over", async ({ page }) => {
  await planGarden(page);
  await page.goto("/");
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

test("a backup made under the FloraScape name still restores", async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on("pageerror", (error) => pageErrors.push(error));
  await planGarden(page);
  await page.goto("/");
  const legacyBackup = await page.evaluate(() => {
    const data: Record<string, unknown> = {};
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("soilmate_")) data[key.replace(/^soilmate_/, "florascape_")] = JSON.parse(localStorage.getItem(key) ?? "null");
    }
    return { app: "florascape", version: 1, exportedAt: new Date().toISOString(), data };
  });

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator(".album-shelf-item")).toHaveCount(0);

  await page.getByLabel("Backup file to restore").setInputFiles({
    name: "florascape-backup-2026-12-01.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(legacyBackup)),
  });
  await expect(page.getByRole("status").filter({ hasText: "Backup restored" })).toBeVisible();
  await expect(page.locator('p.backup-bar-status.ok img[src="/rosie/relieved.svg"]')).toBeVisible();
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  expect(await savedKeys(page)).toContain("soilmate_albums");
  expect(pageErrors).toEqual([]);
});

test("the album's bed editor swaps a plant and both garden views follow", async ({ page }) => {
  await planGarden(page);
  await expect(page.locator("h1")).toHaveCount(1);
  // The editor starts folded under its heading.
  await page.getByText("Edit plant groups").click();
  const trigger = page.locator(".plant-group-adjustment .ui-select-trigger").first();
  await trigger.click();
  // The second option is the first alternative (the first is the current plant).
  const option = page.locator(".ui-select-item").nth(1);
  const newName = (await option.locator("span").first().textContent())?.trim() ?? "";
  expect(newName).not.toBe("");
  await option.click();
  await expect(trigger).toContainText(newName);
  await expect(page.locator(`.diorama-patch[aria-label^="${newName},"]`).first()).toBeVisible();
  await page.getByRole("button", { name: "Layout" }).click();
  await expect(page.locator(`.pixel-zone[aria-label^="${newName},"]`).first()).toBeVisible();
  await expect(page.getByText("Edit plant groups")).toBeVisible();
});

test("the header logo shows Rosie, at 1x on phones", async ({ page }) => {
  await page.goto("/");
  const rosie = page.locator("a.logo img.rosie");
  await expect(rosie).toHaveAttribute("src", "/rosie/hello.svg");
  await expect(rosie).toHaveAttribute("alt", "");
  await expect(rosie).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByRole("link", { name: "SoilMate home" })).toBeVisible();
  await expect.poll(async () => (await rosie.boundingBox())?.width).toBe(64);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(async () => (await rosie.boundingBox())?.width).toBe(32);
});

test("Rosie is happy on a finished plan and surprised when there is none", async ({ page }) => {
  await planGarden(page);
  await expect(page.locator("#album-headline img.rosie")).toHaveAttribute("src", "/rosie/happy.svg");

  await page.evaluate(() => sessionStorage.clear());
  await page.goto("/planner/result");
  await expect(page.getByText("No planner inputs were found.")).toBeVisible();
  await expect(page.locator('img[src="/rosie/surprised.svg"]')).toBeVisible();
});

test("Rosie says oops in the planner until the answers are fixed", async ({ page }) => {
  await page.goto("/planner");
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  await expect(page.locator('.panel-title-wrap img[src="/rosie/curious.svg"]')).toBeVisible();
  const oops = page.locator("p.planner-oops");
  await expect(oops).toHaveCount(0);

  await choose(page, "Garden Type *", "Raised beds");
  await page.getByRole("button", { name: "Next: Your space" }).click();
  await expect(oops).toHaveText("A few answers need a look.");
  await expect(oops.locator('img[src="/rosie/oops.svg"]')).toBeVisible();

  await page.getByLabel("ZIP Code *").fill("80205");
  await expect(oops).toHaveCount(0);
});

test("Rosie minds the empty album shelf and notes the first save", async ({ page }) => {
  await page.goto("/");
  const empty = page.locator("section.album-shelf-empty");
  await expect(empty).toContainText("No albums yet. Every garden you plan is saved here on this device.");
  await expect(empty.locator('img[src="/rosie/curious.svg"]')).toBeVisible();

  await planGarden(page);
  const saved = page.locator("p.album-saved");
  await expect(saved).toHaveText("Saved to your albums on this device.");
  await expect(saved.locator('img[src="/rosie/love.svg"]')).toBeVisible();

  await page.reload();
  await expect(page.locator("#album-headline")).toBeVisible();
  await expect(saved).toHaveCount(0);

  await page.goto("/");
  await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  await expect(empty).toHaveCount(0);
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
