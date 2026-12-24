import { expect, test } from "bun:test";
import { Glob } from "bun";
import { join } from "node:path";

const APP = import.meta.dir;
const LIBRARY = join(APP, "../packages/ui/src");

async function readStylesheets(folder: string) {
  const paths = [...new Glob("**/*.css").scanSync(folder)].sort();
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

const ORDER = "@layer base, ui, app;";

/** True when the stylesheet names the layer order, and the rest is one block of one of these layers. */
function isLayered(text: string, layers: string): boolean {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, "").trim();
  if (!source.startsWith(ORDER)) return false;
  const css = source.slice(ORDER.length).trim();
  return new RegExp(`^@layer (${layers})\\s*\\{`).test(css) && endOfFirstBlock(css) === css.length;
}

// A rule outside every layer beats every layered one, so it would silently override the library.
// Layers rank in the order a page first names them, and Next decides which file loads first, so each file names them all.
test.each([
  ["app", APP, "base|app"],
  ["library", LIBRARY, "ui"],
])("every %s stylesheet is in its layer", async (_, folder, layers) => {
  const stylesheets = await readStylesheets(folder);
  expect(stylesheets.length).toBeGreaterThan(0);
  expect(stylesheets.filter(({ text }) => !isLayered(text, layers)).map(({ path }) => path)).toEqual([]);
});

test("nothing is left of the old styles", async () => {
  const stylesheets = [...(await readStylesheets(APP)), ...(await readStylesheets(LIBRARY))];
  expect(stylesheets.filter(({ text }) => /legacy|--(al|dio)-/.test(text)).map(({ path }) => path)).toEqual([]);
});

/** Every class each stylesheet writes rules for. */
function classesIn(text: string): Set<string> {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [...css.matchAll(/([^{};]+)\{/g)].map(([, selector]) => selector).filter((selector) => !selector.trim().startsWith("@"));
  return new Set(selectors.flatMap((selector) => [...selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map(([, name]) => name)));
}

/** Classes that two stylesheets both style. A drawing file counts as one with the file it's named after. */
function sharedClasses(files: { path: string; text: string }[]): string[] {
  const owners = new Map<string, string>();
  const shared: string[] = [];
  for (const { path, text } of files) {
    const owner = path.replace(/\.art\.css$/, ".css");
    for (const name of classesIn(text)) {
      const other = owners.get(name) ?? owner;
      if (other !== owner) shared.push(`.${name} in ${other} and ${owner}`);
      owners.set(name, other);
    }
  }
  return shared;
}

test("sharedClasses finds a class two files style, and lets a drawing file share", () => {
  const a = { path: "a.css", text: "@layer app { .card { top: 0 } @media (max-width: 1px) { .x.y:hover > .z { top: 0.5rem } } }" };
  expect(sharedClasses([a, { path: "a.art.css", text: "@layer app { .card { left: 0 } }" }])).toEqual([]);
  expect(sharedClasses([a, { path: "b.css", text: "@layer app { /* .card */ .z .new { left: 0 } }" }])).toEqual([".z in a.css and b.css"]);
});

// Clicking through the app loads stylesheets in another order than opening a page directly. Within a layer
// the last one loaded wins, so two files styling the same class could look different each time.
test("no class is styled in two app stylesheets", async () => {
  const stylesheets = await readStylesheets(APP);
  expect(sharedClasses(stylesheets.filter(({ text }) => isLayered(text, "app")))).toEqual([]);
});
