import { expect, test } from "bun:test";
import { Glob } from "bun";
import { join } from "node:path";

const APP = import.meta.dir;
const paths = [...new Glob("**/*.css").scanSync(APP)].filter((path) => path !== "layers.css").sort();
const stylesheets = await Promise.all(paths.map(async (path) => ({ path, text: await Bun.file(join(APP, path)).text() })));

/** The index just past the brace that closes the first block. */
function endOfFirstBlock(css: string): number {
  let depth = 0;
  for (let index = css.indexOf("{"); index >= 0 && index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return index + 1;
  }
  return -1;
}

// A rule outside every layer beats every layered one, so it would silently override the library.
test("every app stylesheet is in a layer", () => {
  expect(stylesheets.length).toBeGreaterThan(0);
  for (const { path, text } of stylesheets) {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    expect(`${path}: ${/^@layer (legacy|app)\s*\{/.test(css)}`).toBe(`${path}: true`);
    expect(`${path}: ${endOfFirstBlock(css) === css.length}`).toBe(`${path}: true`);
  }
});

test("layers.css sets the order", async () => {
  expect((await Bun.file(join(APP, "layers.css")).text()).trim()).toBe("@layer legacy, ui, app;");
});
