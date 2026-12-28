import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { contrastRatio, readTokens } from "./read-tokens";
import { TOKEN_JOBS } from "./token-jobs";

const css = await Bun.file(join(import.meta.dir, "tokens.css")).text();
const t = readTokens(css);
const night = readTokens(css, "night");

for (const [theme, values] of Object.entries({ day: t, night })) {
  describe(theme, () => {
    test.each([
      ["--sm-ink", "--sm-page"], ["--sm-ink", "--sm-paper"], ["--sm-ink", "--sm-field"],
      ["--sm-ink-muted", "--sm-page"], ["--sm-ink-muted", "--sm-paper"], ["--sm-ink-muted", "--sm-field"],
      ["--sm-title", "--sm-page"], ["--sm-title", "--sm-paper"], ["--sm-title", "--sm-field"],
      ["--sm-accent-red", "--sm-paper"], ["--sm-accent-red", "--sm-page"],
      ["--sm-danger", "--sm-field"], ["--sm-on-action", "--sm-action"], ["--sm-on-action", "--sm-solid"],
      ["--sm-on-action", "--sm-garden"], ["--sm-on-action", "--sm-info"],
      ["--sm-on-cloth", "--sm-cloth"], ["--sm-on-cloth", "--sm-frame"], ["--sm-on-cloth", "--sm-garden"],
      ["--sm-on-highlight", "--sm-highlight"],
      ["--sm-danger", "--sm-danger-soft"], ["--sm-on-action", "--sm-action-hover"], ["--sm-on-highlight", "--sm-highlight-hover"],
      ["--sm-ink", "--sm-selected"], ["--sm-placeholder", "--sm-field"],
    ])("%s is readable on %s", (text, surface) => {
      expect(contrastRatio(values[text], values[surface])).toBeGreaterThanOrEqual(4.5);
    });

    test.each([
      ["--sm-focus-on-cloth", "--sm-cloth"], ["--sm-focus-on-cloth", "--sm-frame"], ["--sm-focus-on-cloth", "--sm-solid"],
      ["--sm-focus-on-paper", "--sm-page"], ["--sm-focus-on-paper", "--sm-paper"],
      ["--sm-focus-on-paper", "--sm-field"], ["--sm-focus-on-garden", "--sm-garden"],
      ["--sm-line", "--sm-page"], ["--sm-line", "--sm-paper"], ["--sm-line", "--sm-field"],
      ["--sm-slider", "--sm-paper"],
    ])("%s is visible on %s", (mark, surface) => {
      expect(contrastRatio(values[mark], values[surface])).toBeGreaterThanOrEqual(3);
    });
  });
}

// Only day surfaces use these as text: the stamps on a trading card.
test.each(["--sm-info", "--sm-garden"])("%s is readable on day paper", (text) => {
  expect(contrastRatio(t[text], t["--sm-paper"])).toBeGreaterThanOrEqual(4.5);
});

describe("Night garden", () => {
  const block = css.match(/@media screen \{\s*\[data-theme="night"\] \{([^}]*)\}\s*\}/)?.[1] ?? "";
  const names = (body: string) => [...body.matchAll(/(--sm-[\w-]+):/g)].map(([, name]) => name);
  const dayBlock = css.match(/\[data-surface="day"\] \{([^}]*--sm-ink:[^}]*)\}/)![1];

  test("is only for screens, so paper always gets Day", () => {
    expect(names(block).length).toBeGreaterThan(20);
    expect(css.split('[data-theme="night"]')).toHaveLength(2);
  });
  test("changes only what a day surface can change back", () => {
    expect(names(block).filter((name) => !names(dayBlock).includes(name))).toEqual([]);
  });
  test("has no raw colors of its own", () => {
    expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  test("the browser's own parts, such as scroll bars, follow", () => {
    expect(dayBlock).toContain("color-scheme: light;");
    expect(block).toContain("color-scheme: dark;");
  });
  // Day's chosen option is dark on light, 9:1. Light text on it leaves night no room for that, so this keeps what there is.
  test("no shadow is lighter than the page it falls on", () => {
    const shadows = Object.entries(night).filter(([name]) => name.startsWith("--sm-shadow-") && name !== "--sm-shadow-selected");
    expect(shadows.length).toBeGreaterThan(5);
    const page = contrastRatio(night["--sm-page"], "#000000");
    expect(shadows.filter(([, value]) => contrastRatio(value.match(/#\w{6}/)![0], "#000000") > page)).toEqual([]);
  });
  test("a step that's still locked doesn't look like the open page", () => {
    expect(contrastRatio(night["--sm-locked"], "#000000")).toBeLessThan(contrastRatio(night["--sm-page"], "#000000") - 0.1);
    expect(contrastRatio(night["--sm-ink"], night["--sm-locked"])).toBeGreaterThanOrEqual(4.5);
  });
  test("a chosen option stands out from the others", () => {
    expect(contrastRatio(night["--sm-solid"], night["--sm-field"])).toBeGreaterThanOrEqual(2);
  });
  test("is dark", () => {
    expect(contrastRatio(night["--sm-page"], "#000000")).toBeLessThan(2);
    expect(contrastRatio(night["--sm-page"], t["--sm-page"])).toBeGreaterThan(9);
  });
});

test("readTokens gives the everyday values, not the ones for print or reduced motion", () => {
  const sample = ":root { --a: 1px } @media print { :root { --a: 2px } [data-x] { --b: 3px } } :root { --c: var(--a) }";
  expect(readTokens(sample)).toEqual({ "--a": "1px", "--c": "1px" });
});

test("readTokens puts a theme's values on top of Day's", () => {
  const sample = ":root { --p: 1px; --q: 2px } :root { --a: var(--p); --b: var(--a) } @media screen { [data-theme=\"night\"] { --a: var(--q) } }";
  expect(readTokens(sample)["--b"]).toBe("1px");
  expect(readTokens(sample, "night")).toEqual({ "--p": "1px", "--q": "2px", "--a": "2px", "--b": "2px" });
});

test("contrastRatio matches known values", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  expect(contrastRatio("#e3a72f", "#fbf6e6")).toBeCloseTo(1.98, 2);
});

// Every theme starts from Day's values, so one can sit on any element and its shadows still use its own colors.
test("day values apply to the page, every theme and day surfaces", () => {
  const semanticSelector = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/([^{}]+)\{[^{}]*--sm-ink:/)?.[1].trim().replace(/\s+/g, " ");
  expect(semanticSelector).toBe(':root, [data-theme], [data-surface="day"]');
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
  test("the dark edge of a sheet isn't an outline: on a dark page it can't be seen", () => {
    expect(using(/(?<![\w-])border[\w-]*:[^;]*var\(--sm-frame\)/)).toEqual([
      "app/planner/planner.css .planner-tab[aria-current] .planner-tab-number",
      "packages/ui/src/card/Card.module.css .sheet", "packages/ui/src/card/Card.module.css .box",
      "packages/ui/src/top-bar/TopBar.module.css .bar",
    ]);
  });
  test("ruled paper follows the page", () => {
    expect(using(/repeating-linear-gradient\([^;]*var\(--sm-track\)/)).toEqual([]);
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
  const palette = /^--sm-(green|leaf|cream|brown|red|blue|gold|night)-\d+$/;
  const explained = Object.values(TOKEN_JOBS).flatMap((group) => Object.keys(group)).map((name) => `--sm-${name}`);
  expect(explained.sort()).toEqual(Object.keys(t).filter((name) => !palette.test(name)).sort());
});
