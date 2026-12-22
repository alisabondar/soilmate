import { expect, test, type Page } from "@playwright/test";
import { contrastRatio } from "../packages/ui/src/tokens/read-tokens";
import { openPlannerStep, planGarden, seedPlan } from "./helpers";

interface Ring {
  name: string;
  /** Solid #rrggbb colors; null when the control shows no ring at all. */
  ring: string | null;
  behind: string;
  /** The control's own border, when the ring touches it with no gap. */
  border?: string;
}

/** What the focus ring of the focused control looks like. Runs in the browser. */
function readRing(selector: string | null): Ring | null {
  const target = selector ? document.querySelector(selector) : document.activeElement;
  if (!target || target === document.body || target.tagName === "NEXTJS-PORTAL") return null;

  type Rgba = [number, number, number, number];
  const parse = (color: string): Rgba => {
    const [r, g, b, a = 1] = (color.match(/[\d.]+/g) ?? ["0", "0", "0", "0"]).map(Number);
    return [r, g, b, a];
  };
  const over = (top: Rgba, under: Rgba): Rgba =>
    [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as Rgba;
  const hex = (color: Rgba) => `#${color.slice(0, 3).map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
  // Every see-through layer down to the first solid one.
  const behind = (from: Element | null): Rgba => {
    const color = from ? parse(getComputedStyle(from).backgroundColor) : ([255, 255, 255, 1] as Rgba);
    return color[3] === 1 ? color : over(color, behind(from?.parentElement ?? null));
  };

  const name = `${target.tagName.toLowerCase()}.${target.getAttribute("class") ?? ""} "${(target.getAttribute("aria-label") ?? target.textContent ?? "").trim().slice(0, 40)}"`;
  const box = target.getBoundingClientRect();
  const hidden = box.width < 4 || box.height < 4 || getComputedStyle(target).opacity === "0";
  // A hidden checkbox or radio shows its focus on the card around it.
  for (let element: Element | null = hidden ? target.parentElement : target; element; element = element.parentElement) {
    const style = getComputedStyle(element);
    const outlined = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
    const shadow = element === target ? style.boxShadow.match(/(rgba?\([^)]*\)) 0px 0px 0px [1-9]/)?.[1] : undefined;
    const color = outlined ? style.outlineColor : shadow;
    if (color) {
      const inside = outlined && parseFloat(style.outlineOffset) < 0;
      const surface = behind(inside ? element : element.parentElement);
      const touches = (!outlined || parseFloat(style.outlineOffset) === 0) && parseFloat(style.borderTopWidth) > 0;
      const border = touches ? hex(over(parse(style.borderTopColor), behind(element))) : undefined;
      return { name, ring: hex(over(parse(color), surface)), behind: hex(surface), border };
    }
  }
  return { name, ring: null, behind: hex(behind(target)) };
}

/** The ring's contrast with what's around it. A ring touching a border has to stand out from that too. */
function withContrast(stop: Ring) {
  const { ring, behind, border } = stop;
  const contrast = ring ? Math.min(...[behind, border].filter((color) => color !== undefined).map((color) => contrastRatio(ring, color))) : 0;
  return { ...stop, contrast: Math.round(contrast * 100) / 100 };
}

/** Presses Tab until focus returns to the start, measuring the ring at each control. */
async function collectFocusStops(page: Page) {
  await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
  const stops: ReturnType<typeof withContrast>[] = [];
  for (let press = 0; press < 250; press += 1) {
    await page.keyboard.press("Tab");
    // Patches in the drawn garden show focus by changing fill, so they have no ring to measure.
    const seen = await page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body || element.hasAttribute("data-focus-seen")) return "end";
      element.setAttribute("data-focus-seen", "");
      return element instanceof SVGElement ? "drawing" : "control";
    });
    if (seen === "end") break;
    const stop = seen === "control" ? await page.evaluate(readRing, null) : null;
    if (stop) stops.push(withContrast(stop));
  }
  return stops;
}

const pages: Record<string, (page: Page) => Promise<unknown>> = {
  home: (page) => page.goto("/"),
  "planner step 1": (page) => openPlannerStep(page, 1),
  "planner step 2": (page) => openPlannerStep(page, 2),
  "planner step 3": (page) => openPlannerStep(page, 3),
  results: (page) => planGarden(page),
  "results in Layout view": async (page) => {
    await seedPlan(page);
    await page.goto("/planner/result");
    await page.getByRole("button", { name: "Layout" }).click();
    await page.locator("details").evaluateAll((all) => all.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
  },
  albums: async (page) => {
    await seedPlan(page);
    await page.goto("/albums");
    await expect(page.locator(".album-shelf-item")).toHaveCount(1);
  },
};

for (const [name, open] of Object.entries(pages)) {
  test(`every focus ring is visible: ${name}`, async ({ page }) => {
    await open(page);
    // Start from the top, wherever filling in the page left the focus.
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); window.getSelection()?.removeAllRanges(); });
    const stops = await collectFocusStops(page);
    expect(stops.length).toBeGreaterThan(3);
    expect(stops.filter((stop) => stop.contrast < 3)).toEqual([]);
  });
}

test("the highlighted option in an open list is visible", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByRole("combobox", { name: "Garden Type *" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-highlighted]")).toBeVisible();
  const stop = await page.evaluate(readRing, "[data-highlighted]");
  expect(stop && withContrast(stop).contrast).toBeGreaterThanOrEqual(3);
});
