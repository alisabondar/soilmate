import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { STATES } from "./states";

const ROOT = join(__dirname, "..");
const TEST_COLOR = "rgb(1, 200, 3)";

/** The names in tokens.css that say what a color is for: each points at a color of the palette. */
const tokens = [...readFileSync(join(ROOT, "packages/ui/src/tokens/tokens.css"), "utf8")
  .matchAll(/(--sm-[\w-]+): var\(--sm-[a-z]+-\d+\)/g)].map(([, name]) => name);

/** The classes that .art.css files give a color of their own: a raw one, or one that comes with a plant or feature. */
const drawings = readdirSync(join(ROOT, "app"), { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".art.css"))
  .flatMap((path) => {
    const css = readFileSync(join(ROOT, "app", path), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const named = [...css.matchAll(/(--[\w-]+):\s*#/g)].map(([, name]) => name);
    const ownColor = new RegExp(`#[0-9a-f]{3,8}\\b|rgba?\\(|var\\((${["--rar", "--bg", ...named].join("|")})\\)`, "i");
    return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
      .filter(([, , body]) => ownColor.test(body))
      .flatMap(([, selector]) => [...selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map(([, name]) => name));
  });

/** Runs in the browser. Each color on the page that isn't the test color, once for each element that sets it. */
function findRawColors([testColor, drawn]: [string, string[]]): string[] {
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const solid = (color: string) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = "#000";
    canvas.fillStyle = color.replace(/\s*[,/]\s*0?\.\d+\)$/, ")").replace("rgba", "rgb");
    canvas.fillRect(0, 0, 1, 1);
    return canvas.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
  };
  const wanted = solid(testColor);
  const isClear = (color: string) => color === "none" || /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(color);
  const isDrawn = (element: Element): boolean =>
    Boolean(element.closest('[data-surface="day"]'))
    || drawn.some((name) => element.classList.contains(name))
    // A part without a name of its own, such as a ring on the binder.
    || (!element.classList.length && drawn.some((name) => element.parentElement?.classList.contains(name)));

  const found = new Set<string>();
  for (const element of document.body.querySelectorAll("*")) {
    // Radix keeps an unseen native field behind each of its own: see-through, or one pixel big.
    const { width, height } = element.getBoundingClientRect();
    if (width * height <= 1 || !element.checkVisibility({ opacityProperty: true }) || isDrawn(element)) continue;
    // Inside a drawing made of shapes, every shape is part of it.
    const picture = element.closest("svg");
    if (picture && picture !== element && isDrawn(picture)) continue;

    const style = getComputedStyle(element);
    const parent = element.parentElement ? getComputedStyle(element.parentElement) : null;
    const colors: [string, string][] = [];
    if (element.matches("input[type=range]")) {
      // The browser draws the slider itself. Only its accent is ours.
      colors.push(["accent", style.accentColor]);
    } else {
      colors.push(["background", style.backgroundColor]);
      // An inherited color is its parent's to answer for.
      if (style.color !== parent?.color) colors.push(["text", style.color]);
    }
    for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
      if (parseFloat(style[`border${side}Width`])) colors.push(["border", style[`border${side}Color`]]);
    }
    for (const [color] of style.boxShadow.matchAll(/(?:rgba?|color|oklab|oklch)\([^)]*\)/g)) colors.push(["shadow", color]);
    if (picture && element !== picture) {
      if (style.fill !== parent?.fill) colors.push(["fill", style.fill]);
      if (style.stroke !== parent?.stroke) colors.push(["stroke", style.stroke]);
    }
    for (const [part, color] of colors) {
      if (isClear(color) || solid(color) === wanted) continue;
      const name = typeof element.className === "string" ? element.className : element.getAttribute("class");
      found.add(`${element.tagName.toLowerCase()}.${(name ?? "").trim().replace(/\s+/g, ".")}: ${part} ${color}`);
    }
  }
  return [...found].sort();
}

test("the theme tests know the tokens and the drawings", () => {
  expect(tokens).toEqual(expect.arrayContaining(["--sm-cloth", "--sm-ink", "--sm-action", "--sm-focus-on-paper"]));
  expect(drawings).toEqual(expect.arrayContaining(["home-cover", "home-step-num", "album-packet"]));
  // Drawn, but only in tokens.
  expect(drawings).not.toContain("card-frame");
});

// A theme is a new value for each token. Whatever keeps its color here would stay behind in Night garden.
for (const [name, open] of Object.entries(STATES)) {
  test(`every color comes from a token: ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
    await open(page);
    await page.addStyleTag({
      content: `:root { ${tokens.map((token) => `${token}: ${TEST_COLOR};`).join(" ")} } *, *::before, *::after { transition: none !important; animation: none !important; }`,
    });
    expect(await page.evaluate(findRawColors, [TEST_COLOR, drawings] as [string, string[]])).toEqual([]);
  });
}
