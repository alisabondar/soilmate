import { expect, test, type Page } from "@playwright/test";
import { seedPlan } from "./helpers";

/** The jobs on the only album, as seen on `day`. */
async function jobsOn(page: Page, day: string, fixture: "plan" | "busy-plan" = "plan") {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00Z`));
  await seedPlan(page, fixture);
  await page.goto("/albums");
  return page.locator(".album-shelf-item").getByRole("group");
}

test("an album says what to plant this month", async ({ page }) => {
  const jobs = await jobsOn(page, "2026-06-15");
  await expect(jobs).toHaveAccessibleName("June in your garden");
  await expect(jobs.getByText("Tomato, Basil, Bush Bean, Leaf Lettuce, Spinach")).toBeVisible();
  await expect(jobs.getByText("Plant", { exact: true })).toBeVisible();
  await expect(jobs.getByText("Pick", { exact: true })).toHaveCount(0);
});

test("later in the season it says what to pick", async ({ page }) => {
  const jobs = await jobsOn(page, "2026-09-10");
  await expect(jobs).toHaveAccessibleName("September in your garden");
  await expect(jobs.getByText("Pick", { exact: true })).toBeVisible();
  await expect(jobs.getByText(/Tomato/)).toBeVisible();
});

test("in winter it says when planting starts", async ({ page }) => {
  const jobs = await jobsOn(page, "2026-12-28");
  await expect(jobs.getByText("Nothing to do this month. Planting starts in March.")).toBeVisible();
});

test("once this month's planting is behind you, it points to next year", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-03-25T12:00:00Z"));
  await seedPlan(page);
  await page.addInitScript(() => {
    const [album] = JSON.parse(localStorage.getItem("soilmate_albums")!);
    album.result.plan.layout.plants = album.result.plan.layout.plants.filter((plant: { name: string }) => plant.name === "Spinach");
    album.result.generatedAt = album.result.aiGeneratedAt = "2026-01-10T12:00:00Z";
    album.result.updatedAt = "2026-03-20T12:00:00Z";
    album.result.stamps = { spinach: "harvested" };
    localStorage.setItem("soilmate_albums", JSON.stringify([album]));
  });
  await page.goto("/albums");
  await expect(page.getByText("Nothing to do this month. Planting starts next March.")).toBeVisible();
});

test("a plant stamped Planted is no longer listed", async ({ page }) => {
  const jobs = await jobsOn(page, "2026-06-15", "busy-plan");
  await expect(jobs.getByText("Pea", { exact: true })).toBeVisible();
  await expect(jobs.getByText(/Tomato|Radish/)).toHaveCount(0);
});

test("albums side by side line up, however many jobs each has", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-07-28T12:00:00Z"));
  await seedPlan(page, "plan", "busy-plan");
  await page.goto("/albums");
  await expect(page.locator(".album-month")).toHaveCount(2);
  for (const part of [".album-month-title", ".album-shelf-remove"]) {
    const [left, right] = await page.locator(part).evaluateAll((all) => all.map((item) => item.getBoundingClientRect().top));
    expect(left, part).toBe(right);
  }
});
