import { expect, test, type Page } from "@playwright/test";
import { STATES } from "./states";

test("every page has one main navigation and one footer", async ({ page }) => {
  for (const name of ["home", "planner-1", "results-error", "results", "albums"]) {
    await STATES[name](page);
    await expect(page.getByRole("navigation", { name: "Main" }), name).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "SoilMate home" }), name).toHaveAttribute("href", "/");
    await expect(page.locator("footer"), name).toHaveCount(1);
  }
});

test("on a phone, the footer leads to the albums", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await STATES["planner-1"](page);
  await page.locator("footer").getByRole("link", { name: "Your albums" }).click();
  await expect(page).toHaveURL(/\/albums$/);
});

test("on a wide screen, only the top bar links to the albums", async ({ page }) => {
  await STATES.home(page);
  await expect(page.getByRole("link", { name: "Your albums" })).toHaveCount(1);
  await expect(page.locator("footer").getByRole("link")).toHaveCount(0);
});

test("an address that leads nowhere says so, and offers a way back", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found · SoilMate");
  await expect(page.getByRole("heading", { level: 1, name: "Nothing planted here" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
  await page.getByRole("main").getByRole("link", { name: "Back to the start" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test.describe("Pop-ups", () => {
  const popUps = (page: Page) => page.locator(".progress-toasts").getByRole("status");
  const send = (page: Page, name: string, detail: unknown) =>
    page.evaluate(([event, data]) => window.dispatchEvent(new CustomEvent(event as string, { detail: data })), [name, detail] as const);

  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    // The badge fills in once the page is running, so pop-ups are listening too.
    await expect(page.getByRole("progressbar", { name: /Gardener level/ })).toBeVisible();
  });

  test("an award shows its points, level and badge for 3.6 seconds", async ({ page }) => {
    await send(page, "soilmate:progress", {
      state: { xp: 100, badges: [] }, xpGained: 15, leveledUp: true, newBadges: [{ id: "first-plan", title: "First Page", description: "" }],
    });
    await expect(popUps(page).getByText("+15 XP")).toBeVisible();
    await expect(popUps(page).getByText(/^Level up! Level 2 · /)).toBeVisible();
    await expect(popUps(page).getByText("Badge: First Page")).toBeVisible();
    await page.clock.runFor(3400);
    await expect(popUps(page).locator("p")).toHaveCount(3);
    await page.clock.runFor(400);
    await expect(popUps(page).locator("p")).toHaveCount(0);
  });

  test("the same notice again is announced again, and still shows once", async ({ page }) => {
    await send(page, "soilmate:notice", "Shuffle undone");
    await popUps(page).locator("p").evaluate((first) => { (window as unknown as { first: Element }).first = first; });
    await page.clock.runFor(3000);
    await send(page, "soilmate:notice", "Shuffle undone");
    await expect(popUps(page).getByText("Shuffle undone")).toHaveCount(1);
    // Screen readers read what's added, so it has to be a new one.
    expect(await page.evaluate(() => (window as unknown as { first: Element }).first.isConnected)).toBe(false);
    await page.clock.runFor(3000);
    await expect(popUps(page).getByText("Shuffle undone")).toHaveCount(1);
  });

  test("a notice shows once, for 4 seconds", async ({ page }) => {
    await send(page, "soilmate:notice", "Saved to your albums");
    await send(page, "soilmate:notice", "Saved to your albums");
    await expect(popUps(page).getByText("Saved to your albums")).toHaveCount(1);
    await page.clock.runFor(3800);
    await expect(popUps(page).getByText("Saved to your albums")).toHaveCount(1);
    await page.clock.runFor(400);
    await expect(popUps(page).getByText("Saved to your albums")).toHaveCount(0);
  });
});
