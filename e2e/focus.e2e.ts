import { expect, test, type Page } from "@playwright/test";
import { openPlannerStep, planGarden, seedPlan } from "./helpers";

interface Ring {
  name: string;
  /** Where the ring should be drawn, in viewport pixels. Null when the control shows no ring at all. */
  band: { x: number; y: number; width: number; height: number; thickness: number } | null;
  /** The ring touches the control's own border, so it could pass for a thicker one. */
  touchesBorder: boolean;
}

/** Finds the focus ring of a control and scrolls it into view. Runs in the browser. */
function findRing(selector: string | null): Ring | null {
  const target = selector ? document.querySelector(selector) : document.activeElement;
  if (!target || target === document.body || target.tagName === "NEXTJS-PORTAL") return null;

  const name = `${target.tagName.toLowerCase()}.${target.getAttribute("class") ?? ""} "${(target.getAttribute("aria-label") ?? target.textContent ?? "").trim().slice(0, 40)}"`;
  const size = target.getBoundingClientRect();
  const hidden = size.width < 4 || size.height < 4 || getComputedStyle(target).opacity === "0";
  // A hidden checkbox or radio shows its focus on the card around it.
  for (let element: Element | null = hidden ? target.parentElement : target; element; element = element.parentElement) {
    const style = getComputedStyle(element);
    const thickness = style.outlineStyle === "none" ? 0 : parseFloat(style.outlineWidth);
    if (!thickness) continue;
    element.setAttribute("data-ring", "");
    if (!selector) element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    const box = element.getBoundingClientRect();
    const offset = parseFloat(style.outlineOffset);
    const grow = offset + thickness;
    return {
      name,
      band: { x: box.x - grow, y: box.y - grow, width: box.width + 2 * grow, height: box.height + 2 * grow, thickness },
      touchesBorder: offset === 0 && parseFloat(style.borderTopWidth) > 0,
    };
  }
  return { name, band: null, touchesBorder: false };
}

/** The sides of the ring that stand out at least 3:1 from what's there without it. Runs in the browser. */
async function visibleSides({ shots, clip, band }: { shots: string[]; clip: { x: number; y: number }; band: NonNullable<Ring["band"]> }) {
  const [withRing, without] = await Promise.all(shots.map(async (shot) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (char) => char.charCodeAt(0))]));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
  }));
  const luminance = (data: Uint8ClampedArray, at: number) => {
    const [r, g, b] = [0, 1, 2].map((i) => {
      const channel = data[at + i] / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const standsOut = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= withRing.width || y >= withRing.height) return false;
    const at = (y * withRing.width + x) * 4;
    const [dark, light] = [luminance(withRing.data, at), luminance(without.data, at)].sort((a, b) => a - b);
    return (light + 0.05) / (dark + 0.05) >= 3;
  };
  // Only the middle fifth of each side, so round corners don't count against a ring.
  const left = Math.round(band.x - clip.x);
  const top = Math.round(band.y - clip.y);
  const right = left + Math.round(band.width) - 1;
  const bottom = top + Math.round(band.height) - 1;
  const sides = { top: 0, bottom: 0, left: 0, right: 0 };
  const across = Math.max(3, Math.floor(band.width / 5));
  const down = Math.max(3, Math.floor(band.height / 5));
  for (let depth = 0; depth < band.thickness; depth += 1) {
    for (let step = 0; step < across; step += 1) {
      const x = left + Math.floor((band.width - across) / 2) + step;
      sides.top += Number(standsOut(x, top + depth)) / (across * band.thickness);
      sides.bottom += Number(standsOut(x, bottom - depth)) / (across * band.thickness);
    }
    for (let step = 0; step < down; step += 1) {
      const y = top + Math.floor((band.height - down) / 2) + step;
      sides.left += Number(standsOut(left + depth, y)) / (down * band.thickness);
      sides.right += Number(standsOut(right - depth, y)) / (down * band.thickness);
    }
  }
  return Object.entries(sides).filter(([, share]) => share > 0.6).map(([side]) => side);
}

/** Which sides of a control's focus ring can be seen. Compares pictures with and without it. */
async function measureRing(page: Page, selector: string | null = null) {
  const ring = await page.evaluate(findRing, selector);
  if (!ring?.band) return ring && { name: ring.name, visible: "" };
  const viewport = page.viewportSize()!;
  const x = Math.max(0, Math.floor(ring.band.x));
  const y = Math.max(0, Math.floor(ring.band.y));
  const clip = {
    x, y,
    width: Math.min(viewport.width, Math.ceil(ring.band.x + ring.band.width)) - x,
    height: Math.min(viewport.height, Math.ceil(ring.band.y + ring.band.height)) - y,
  };
  const withRing = await page.screenshot({ clip });
  await page.evaluate(() => { document.querySelector<HTMLElement>("[data-ring]")!.style.outlineColor = "transparent"; });
  const without = await page.screenshot({ clip });
  await page.evaluate(() => {
    const element = document.querySelector<HTMLElement>("[data-ring]")!;
    element.style.outlineColor = "";
    element.removeAttribute("data-ring");
  });
  const shots = [withRing, without].map((shot) => shot.toString("base64"));
  const sides = await page.evaluate(visibleSides, { shots, clip, band: ring.band });
  return { name: ring.name, visible: ring.touchesBorder ? "" : sides.join(" ") };
}

/** Presses Tab until focus returns to the start, measuring the ring at each control. */
async function collectFocusStops(page: Page) {
  // Tab scrolls smoothly on this site, so without this a control is still moving while it's measured.
  await page.addStyleTag({
    content: "html { scroll-behavior: auto !important; } *, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }",
  });
  // Changing planner steps starts a smooth scroll of its own; let it finish.
  await page.evaluate(async () => {
    for (let last = -1, still = 0; still < 10; last = window.scrollY) {
      await new Promise(requestAnimationFrame);
      still = window.scrollY === last ? still + 1 : 0;
    }
  });
  const stops: { name: string; visible: string }[] = [];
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
    const stop = seen === "control" ? await measureRing(page) : null;
    if (stop) stops.push(stop);
  }
  return stops;
}

/** A button's own hard shadow may hide two sides of its ring, but no more. */
const isVisible = (stop: { visible: string } | null) => (stop?.visible.split(" ").filter(Boolean).length ?? 0) >= 2;

const pages: Record<string, (page: Page) => Promise<unknown>> = {
  home: (page) => page.goto("/"),
  "planner step 1": (page) => openPlannerStep(page, 1),
  "planner step 2": (page) => openPlannerStep(page, 2),
  "planner step 3": (page) => openPlannerStep(page, 3),
  results: (page) => planGarden(page),
  "results with two beds": async (page) => {
    await seedPlan(page);
    await page.goto("/planner/result");
    await expect(page.getByRole("tab", { name: /^Bed 2/ })).toBeVisible();
  },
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
    expect(stops.filter((stop) => !isVisible(stop))).toEqual([]);
  });
}

test("the highlighted option in an open list is visible", async ({ page }) => {
  await openPlannerStep(page, 1);
  await page.getByRole("combobox", { name: "Garden Type *" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-highlighted]")).toBeVisible();
  const stop = await measureRing(page, "[data-highlighted]");
  expect(isVisible(stop)).toBe(true);
});
