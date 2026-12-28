import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { contrastRatio, readTokens } from "./read-tokens";
import { TOKEN_JOBS } from "./token-jobs";

const css = await Bun.file(join(import.meta.dir, "tokens.css")).text();
const t = readTokens(css);

test.each([
  ["--sm-ink", "--sm-page"], ["--sm-ink", "--sm-paper"], ["--sm-ink", "--sm-field"],
  ["--sm-ink-muted", "--sm-page"], ["--sm-ink-muted", "--sm-paper"],
  ["--sm-title", "--sm-page"], ["--sm-accent-red", "--sm-paper"], ["--sm-accent-red", "--sm-page"], ["--sm-info", "--sm-paper"],
  ["--sm-danger", "--sm-field"], ["--sm-on-action", "--sm-action"], ["--sm-on-action", "--sm-solid"],
  ["--sm-on-cloth", "--sm-cloth"], ["--sm-on-cloth", "--sm-frame"], ["--sm-on-cloth", "--sm-garden"],
  ["--sm-on-highlight", "--sm-highlight"], ["--sm-garden", "--sm-paper"],
  ["--sm-danger", "--sm-danger-soft"], ["--sm-on-action", "--sm-action-hover"], ["--sm-on-highlight", "--sm-highlight-hover"],
  ["--sm-ink", "--sm-selected"], ["--sm-placeholder", "--sm-field"],
])("%s is readable on %s", (text, surface) => {
  expect(contrastRatio(t[text], t[surface])).toBeGreaterThanOrEqual(4.5);
});

test.each([
  ["--sm-focus-on-cloth", "--sm-cloth"], ["--sm-focus-on-cloth", "--sm-frame"],
  ["--sm-focus-on-paper", "--sm-page"], ["--sm-focus-on-paper", "--sm-paper"],
  ["--sm-focus-on-paper", "--sm-field"], ["--sm-focus-on-garden", "--sm-garden"],
])("%s is visible on %s", (ring, surface) => {
  expect(contrastRatio(t[ring], t[surface])).toBeGreaterThanOrEqual(3);
});

test("readTokens gives the everyday values, not the ones for print or reduced motion", () => {
  const sample = ":root { --a: 1px } @media print { :root { --a: 2px } [data-x] { --b: 3px } } :root { --c: var(--a) }";
  expect(readTokens(sample)).toEqual({ "--a": "1px", "--c": "1px" });
});

test("contrastRatio matches known values", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  expect(contrastRatio("#e3a72f", "#fbf6e6")).toBeCloseTo(1.98, 2);
});

test("day values apply to the page, the day theme and day surfaces", () => {
  const semanticSelector = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/([^{}]+)\{[^{}]*--sm-ink:/)?.[1].trim().replace(/\s+/g, " ");
  expect(semanticSelector).toBe(':root, [data-theme="day"], [data-surface="day"]');
});

// Day gives some jobs the same color; another theme won't. So each job has a name, and these mix-ups would only show there.
describe("each color does its own job", async () => {
  const root = join(import.meta.dir, "../../../..");
  const folders = ["app", "packages/ui/src", "packages/ui/.storybook"];
  const paths = (await Promise.all(folders.map((folder) => Array.fromAsync(new Bun.Glob(`${folder}/**/*.css`).scan({ cwd: root, dot: true }))))).flat().sort();
  const rules = (await Promise.all(paths.map(async (path) =>
    [...(await Bun.file(join(root, path)).text()).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ name: `${path} ${selector.trim()}`, body })),
  ))).flat().filter(({ name }) => !name.startsWith("packages/ui/src/tokens/tokens.css"));
  const using = (pattern: RegExp) => rules.filter(({ body }) => pattern.test(body)).map(({ name }) => name);

  test("the stylesheets were found", () => {
    expect(paths.length).toBeGreaterThan(20);
    expect(rules.length).toBeGreaterThan(300);
  });
  // Paper isn't listed: the planner puts it on ink, and those two swap together.
  test("text never borrows a surface's color", () => {
    expect(using(/(?<![\w-])color: var\(--sm-(page|field|cloth|frame|garden)\)/)).toEqual([]);
  });
  test("small red text isn't the button's red, which is too dark for a dark page", () => {
    expect(using(/(?<![\w-])color: var\(--sm-action\)/)).toEqual([]);
  });
  test("a day surface sets its own text color, or it would inherit the page's", () => {
    expect(css).toMatch(/\[data-surface="day"\] \{\s*color: var\(--sm-ink\);/);
  });
  test("lines don't borrow the text's color", () => {
    expect(using(/(?<![\w-])(border|outline)[\w-]*:[^;]*var\(--sm-ink\)/)).toEqual([]);
  });
  test("whatever sits on gold says so", () => {
    const gold = rules.filter(({ body }) => /(?<![\w-])background: var\(--sm-highlight\)/.test(body) && !/height: 100%/.test(body));
    expect(gold.length).toBeGreaterThan(4);
    expect(gold.filter(({ body }) => !body.includes("color: var(--sm-on-highlight)")).map(({ name }) => name)).toEqual([]);
  });
  test("text on gold goes back to ink where the gold doesn't reach", () => {
    const planner = rules.filter(({ name }) => /planner\.css \.planner-tab(-number|:disabled)$/.test(name));
    expect(planner.map(({ body }) => body.includes("color: var(--sm-ink);"))).toEqual([true, true]);
  });
  test("the month slider isn't the garden's green, which also sits behind light text", () => {
    expect(using(/accent-color: var\(--sm-slider\)/)).toEqual(["app/components/garden.css .diorama-slider"]);
    expect(contrastRatio(t["--sm-slider"], t["--sm-paper"])).toBeGreaterThanOrEqual(3);
  });
  test("ruled paper follows the page", () => {
    expect(using(/repeating-linear-gradient\([^;]*#e6d9b5/)).toEqual([]);
  });
  test("only the table itself is cloth", () => {
    expect(using(/(?<![\w-])background(-color)?: var\(--sm-cloth\)/)).toEqual([
      "app/base.css body", "app/components/looks/album.css .look-album", "packages/ui/.storybook/preview.css .story-surface.is-cloth",
    ]);
  });
});

test("every color comes from a primitive, and none is missing", () => {
  expect(Object.keys(t).filter((name) => /^#[0-9a-f]{6}$/.test(t[name])).length).toBeGreaterThanOrEqual(18);
  expect(Object.values(t).filter((value) => value.includes("undefined"))).toEqual([]);
});

// The pixel font is drawn 1.227 times its set size, because of font-size-adjust. If one size is what
// another is drawn at (12px and 14.72px), Chrome mixes the two up and enlarges the smaller one twice.
test("no text size is the drawn size of another", () => {
  const sizes = Object.entries(t).filter(([name]) => /^--sm-text-\d+$/.test(name)).map(([, value]) => parseFloat(value) * 16);
  expect(sizes.length).toBe(10);
  const clashes = sizes.flatMap((set) => sizes.filter((other) => Math.abs(set * 1.227 - other) < 0.1).map((other) => `${set}px is drawn at ${other}px`));
  expect(clashes).toEqual([]);
});

test("the docs explain every token except the raw palette", () => {
  const palette = /^--sm-(green|leaf|cream|brown|red|blue|gold)-\d+$/;
  const explained = Object.values(TOKEN_JOBS).flatMap((group) => Object.keys(group)).map((name) => `--sm-${name}`);
  expect(explained.sort()).toEqual(Object.keys(t).filter((name) => !palette.test(name)).sort());
});
