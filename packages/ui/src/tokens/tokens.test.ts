import { expect, test } from "bun:test";
import { join } from "node:path";
import { contrastRatio, readTokens } from "./read-tokens";

const css = await Bun.file(join(import.meta.dir, "tokens.css")).text();
const t = readTokens(css);

test.each([
  ["--sm-ink", "--sm-page"], ["--sm-ink", "--sm-paper"], ["--sm-ink", "--sm-field"],
  ["--sm-ink-muted", "--sm-page"], ["--sm-ink-muted", "--sm-paper"],
  ["--sm-title", "--sm-page"], ["--sm-action", "--sm-paper"], ["--sm-info", "--sm-paper"],
  ["--sm-danger", "--sm-field"], ["--sm-on-action", "--sm-action"],
  ["--sm-page", "--sm-cloth"], ["--sm-ink", "--sm-highlight"], ["--sm-garden", "--sm-paper"],
  ["--sm-danger", "--sm-danger-soft"], ["--sm-on-action", "--sm-action-hover"], ["--sm-ink", "--sm-highlight-hover"],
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

test("every color comes from a primitive, and none is missing", () => {
  expect(Object.keys(t).filter((name) => /^#[0-9a-f]{6}$/.test(t[name])).length).toBeGreaterThanOrEqual(18);
  expect(Object.values(t).filter((value) => value.includes("undefined"))).toEqual([]);
});
