import { expect, type Page, type Route } from "@playwright/test";
import { choose, openPlannerStep, openResults, seedInput, seedPlan } from "./helpers";

/** Opens every fold on the page, and moves the garden on to August, when its first crops are finished. */
async function openEverything(page: Page) {
  await page.getByRole("button", { name: "Show Aug" }).click();
  await page.locator("details").evaluateAll((all) => all.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
}

async function openNotes(page: Page, tab: string) {
  await openResults(page, "busy-plan");
  await page.getByRole("tab", { name: tab }).click();
}

const PLAN_REQUEST = "**/api/generate-garden-plan";

/** Every page in every state worth looking at. The screenshot, fit and accessibility tests all walk this list. */
export const STATES: Record<string, (page: Page) => Promise<unknown>> = {
  home: async (page) => {
    await page.goto("/");
    await expect(page.locator(".diorama-bed-top").first()).toBeVisible();
  },
  "planner-1": (page) => openPlannerStep(page, 1),
  "planner-2": (page) => openPlannerStep(page, 2),
  "planner-3": (page) => openPlannerStep(page, 3),
  "planner-errors": async (page) => {
    await openPlannerStep(page, 1);
    await page.getByRole("button", { name: "Next: Your space" }).click();
    await expect(page.getByText("Hmm, a few answers need a look.")).toBeVisible();
  },
  "planner-in-ground": async (page) => {
    await openPlannerStep(page, 1);
    await page.getByLabel("ZIP Code *").fill("80205");
    await choose(page, "Garden Type *", "In-ground");
    await page.getByRole("button", { name: "Next: Your space" }).click();
    await page.getByRole("button", { name: "South", exact: true }).click();
    await page.getByRole("button", { name: "West", exact: true }).click();
    await choose(page, "Plot layout *", "Divide it into sections");
    await expect(page.getByLabel("Number of sections *")).toBeVisible();
  },
  "planner-two-beds": async (page) => {
    await openPlannerStep(page, 2);
    await page.getByRole("button", { name: /^Duplicate/ }).click();
    await expect(page.getByRole("button", { name: "Remove" })).toHaveCount(2);
  },
  "planner-chosen": async (page) => {
    await openPlannerStep(page, 3);
    await page.getByRole("checkbox", { name: "Vegetables" }).click();
  },
  loading: async (page) => {
    await seedInput(page);
    // Never answered, so the page stays as it is.
    await page.route(PLAN_REQUEST, () => new Promise<void>(() => {}));
    await page.goto("/planner/result");
    await expect(page.getByRole("list", { name: "Plan generation in progress" })).toBeVisible();
  },
  "results-error": async (page) => {
    await seedInput(page);
    await page.route(PLAN_REQUEST, (route: Route) =>
      route.fulfill({ status: 500, json: { error: "Garden planning is busy right now. Try again in a minute, or start from the starter plan." } }));
    await page.goto("/planner/result");
    await expect(page.getByRole("button", { name: "Use Starter Plan" })).toBeVisible();
  },
  "results-empty": async (page) => {
    await page.goto("/planner/result");
    await expect(page.getByRole("button", { name: "View Example" })).toBeVisible();
  },
  results: (page) => openResults(page),
  "results-layout": async (page) => {
    await openResults(page);
    await page.getByRole("radio", { name: "Layout" }).click();
  },
  "results-busy": async (page) => {
    await openResults(page, "busy-plan");
    await openEverything(page);
  },
  "results-changed": async (page) => {
    await openResults(page, "busy-plan");
    await page.getByRole("button", { name: "Swap Tomato → Pole Bean" }).click();
    await expect(page.getByRole("button", { name: "Undo swap" })).toHaveCount(2);
  },
  "notes-neighbors": (page) => openNotes(page, "Neighbors"),
  "notes-tips": (page) => openNotes(page, "Tips"),
  "notes-rotation": (page) => openNotes(page, "Crop rotation"),
  albums: async (page) => {
    await seedPlan(page);
    await page.goto("/albums");
    await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  },
  "albums-empty": async (page) => {
    await page.goto("/albums");
    await expect(page.getByText("No albums yet.")).toBeVisible();
  },
  "albums-removed": async (page) => {
    await seedPlan(page, "plan", "busy-plan");
    await page.goto("/albums");
    await page.getByRole("button", { name: /^Remove album/ }).first().click();
    await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
    await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  },
  "not-found": async (page) => {
    await page.goto("/no-such-page");
    await expect(page.getByRole("heading", { name: "Nothing planted here" })).toBeVisible();
  },
};
