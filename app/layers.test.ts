import { expect, test } from "bun:test";
import { Glob } from "bun";
import { join } from "node:path";

const APP = import.meta.dir;
const LIBRARY = join(APP, "../packages/ui/src");

async function readStylesheets(folder: string) {
  const paths = [...new Glob("**/*.css").scanSync(folder)].filter((path) => path !== "layers.css").sort();
  return Promise.all(paths.map(async (path) => ({ path, text: await Bun.file(join(folder, path)).text() })));
}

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

/** True when the whole stylesheet is one block of one of these layers. */
function isLayered(text: string, layers: string): boolean {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  return new RegExp(`^@layer (${layers})\\s*\\{`).test(css) && endOfFirstBlock(css) === css.length;
}

// A rule outside every layer beats every layered one, so it would silently override the library.
test.each([
  ["app", APP, "legacy|app"],
  ["library", LIBRARY, "ui"],
])("every %s stylesheet is in its layer", async (_, folder, layers) => {
  const stylesheets = await readStylesheets(folder);
  expect(stylesheets.length).toBeGreaterThan(0);
  expect(stylesheets.filter(({ text }) => !isLayered(text, layers)).map(({ path }) => path)).toEqual([]);
});

test("layers.css sets the order", async () => {
  expect((await Bun.file(join(APP, "layers.css")).text()).trim()).toBe("@layer legacy, ui, app;");
});
