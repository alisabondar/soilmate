import { expect, test, type Page } from "@playwright/test";
import { STATES } from "./states";

const NIGHT_CLOTH = "rgb(13, 24, 19)";
const DAY_CLOTH = "rgb(47, 74, 58)";

const theme = (page: Page) => page.getByRole("radiogroup", { name: "Theme" });
const choose = (page: Page, choice: "Day" | "Night" | "Match my device") => theme(page).getByRole("radio", { name: choice }).click();
const cloth = (page: Page) => expect(page.locator("body"));

test("it's Day until someone chooses, even on a dark device", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await STATES.home(page);
  await expect(theme(page).getByRole("radio", { name: "Day" })).toBeChecked();
  await cloth(page).toHaveCSS("background-color", DAY_CLOTH);
});

test("Night stays on after a reload and on the next page", async ({ page }) => {
  await STATES.home(page);
  await choose(page, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await page.reload();
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
  await page.getByRole("link", { name: "Start planning" }).first().click();
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await choose(page, "Day");
  await cloth(page).toHaveCSS("background-color", DAY_CLOTH);
});

test("Night is on before anything is drawn, and nothing complains", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") problems.push(message.text()); });
  page.on("pageerror", (error) => problems.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("soilmate_theme", "night");
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      (window as unknown as { atBody?: string }).atBody = document.documentElement.dataset.theme;
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await STATES.home(page);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
  expect(await page.evaluate(() => (window as unknown as { atBody?: string }).atBody)).toBe("night");
  expect(problems).toEqual([]);
});

for (const [saved, name] of [[null, "Day"], ["night", "Night"], ["device", "Match my device"]] as const) {
  test(`while the page is still loading, the switch already shows ${name}`, async ({ page }) => {
    if (saved) await page.addInitScript((choice) => localStorage.setItem("soilmate_theme", choice), saved);
    // The page's own programs never arrive, so it stays as it was sent.
    await page.route(/\/_next\/static\/.*\.js/, (route) => route.abort());
    await page.goto("/albums");
    const backgrounds = await theme(page).getByRole("radio").evaluateAll((options) =>
      options.map((option) => [option.getAttribute("aria-label"), getComputedStyle(option).backgroundColor]));
    const filled = backgrounds.filter(([, color]) => color !== "rgba(0, 0, 0, 0)").map(([label]) => label);
    expect(filled).toEqual([name]);
  });
}

test("Match my device follows the device, also while the page is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await STATES.home(page);
  await choose(page, "Match my device");
  await cloth(page).toHaveCSS("background-color", DAY_CLOTH);
  await page.emulateMedia({ colorScheme: "dark" });
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await page.reload();
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(theme(page).getByRole("radio", { name: "Match my device" })).toBeChecked();
});

test("another tab's choice reaches this one", async ({ page, context }) => {
  await STATES.home(page);
  const other = await context.newPage();
  await STATES["albums-empty"](other);
  await choose(other, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
});

test("a page the back button brings back catches up", async ({ page }) => {
  await STATES.home(page);
  // Storage events don't reach a page while it's put away.
  await page.evaluate(() => {
    localStorage.setItem("soilmate_theme", "night");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
});

test("with storage blocked, the switch still works for this visit", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("blocked", "SecurityError"); } });
  });
  await page.goto("/planner");
  await choose(page, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
});

test("a choice made elsewhere while the page is still loading isn't missed", async ({ page }) => {
  await page.addInitScript(() => {
    // After the script in the page's head has run, and before React has.
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      localStorage.setItem("soilmate_theme", "night");
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await STATES.home(page);
  await expect(theme(page).getByRole("radio", { name: "Night" })).toBeChecked();
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
});

test("a choice that couldn't be saved gives way to a later one from another tab", async ({ page, context }) => {
  await STATES["albums-empty"](page);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await choose(page, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  const other = await context.newPage();
  await STATES["albums-empty"](other);
  await choose(other, "Match my device");
  await expect(theme(page).getByRole("radio", { name: "Match my device" })).toBeChecked();
  await cloth(page).toHaveCSS("background-color", DAY_CLOTH);
});

// Not while a plan is being made: that screen has no footer.
test("each page has one switch: in the top bar, or in the footer on a phone", async ({ page }) => {
  const bar = page.getByRole("navigation", { name: "Main" }).getByRole("radiogroup", { name: "Theme" });
  const footer = page.locator("footer").getByRole("radiogroup", { name: "Theme" });
  for (const name of ["home", "planner-1", "results-error", "results", "albums"]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await STATES[name](page);
    await expect(bar, name).toBeVisible();
    await expect(footer, name).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(bar, name).toBeHidden();
    await expect(footer, name).toBeVisible();
  }
});

test("plant cards look the same at night", async ({ page }) => {
  const colors = () => page.locator(".album-card").first().evaluate((card) =>
    [card, ...card.querySelectorAll("*")].map((element) => {
      const { color, backgroundColor, borderTopColor, boxShadow } = getComputedStyle(element);
      return [color, backgroundColor, borderTopColor, boxShadow].join(" ");
    }));
  await STATES.results(page);
  const day = await colors();
  expect(day.length).toBeGreaterThan(5);
  await choose(page, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  expect(await colors()).toEqual(day);
});

test("the album's cover keeps its green at night", async ({ page }) => {
  await STATES.home(page);
  await choose(page, "Night");
  await cloth(page).toHaveCSS("background-color", NIGHT_CLOTH);
  await expect(page.locator(".home-cover")).toHaveCSS("background-color", "rgb(31, 51, 40)");
});

// 16px less than the window, for browsers whose scrollbar takes up room.
test("the home page's top bar still fits on one row in a 1024px window", async ({ page }) => {
  await page.setViewportSize({ width: 1008, height: 800 });
  await STATES.home(page);
  const middles = await page.getByRole("navigation", { name: "Main" }).evaluate((bar) =>
    [...bar.querySelectorAll('.level-badge, a, [role="radiogroup"]')].map((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return (top + bottom) / 2;
    }));
  expect(middles.length).toBeGreaterThan(5);
  expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(4);
});
