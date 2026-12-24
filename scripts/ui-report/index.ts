/**
 * bun run ui:report            Prints how far the app has moved onto the design system, as Markdown.
 * bun run ui:report --check    Also fails when a stylesheet has more raw values than ui-budget.json allows,
 *                              or ui-exceptions.json lists a raw element that has gone.
 * bun run ui:report --update   Lowers ui-budget.json to today's counts. It never raises one.
 */
import { join } from "node:path";
import stylelint from "stylelint";
import { compareBudget, compareExceptions, countRawElements, measureCss, measureTsx, type Exception, type SourceFile } from "./measure";

const root = join(import.meta.dir, "../..");
const budgetPath = join(root, "ui-budget.json");
const [mode] = process.argv.slice(2);
if (mode && mode !== "--check" && mode !== "--update") {
  console.error(`Unknown option ${mode}. Use --check or --update.`);
  process.exit(2);
}

async function read(pattern: string): Promise<SourceFile[]> {
  const paths = (await Array.fromAsync(new Bun.Glob(pattern).scan(root))).sort();
  return Promise.all(paths.map(async (path) => ({ path, text: await Bun.file(join(root, path)).text() })));
}

/** Raw values the style lint finds in each stylesheet. Switching the lint off in a comment doesn't hide them. */
async function countRawValues(): Promise<Record<string, number>> {
  const { results } = await stylelint.lint({
    cwd: root,
    files: ["app/**/*.css", "packages/ui/src/**/*.css"],
    ignoreDisables: true,
  });
  const broken = results.flatMap((result) => [...result.parseErrors, ...result.invalidOptionWarnings]);
  if (broken.length) throw new Error(`stylelint couldn't run properly: ${JSON.stringify(broken[0])}`);
  return Object.fromEntries(
    results
      .map((result) => [result.source!.slice(root.length + 1), result.warnings.length] as const)
      .sort(([a], [b]) => a.localeCompare(b)),
  );
}

const css = measureCss((await read("app/**/*.css")).filter(({ path }) => !path.endsWith(".art.css")));
const components = await read("app/**/*.tsx");
const exceptions: Exception[] = await Bun.file(join(root, "ui-exceptions.json")).json();
const raw = compareExceptions(countRawElements(components), exceptions);
const tsx = measureTsx(components, raw.listed);
const rawValues = await countRawValues();
const total = Object.values(rawValues).reduce((sum, count) => sum + count, 0);
const percent = (share: number) => `${Math.round(share * 100)}%`;

// "Start" is what the design doc counted on 2026-12-21, before V3.
const rows: [measure: string, start: string, now: string | number, target: string][] = [
  ["Distinct hex colors", "209", css.hexColors, "0"],
  ["Distinct font sizes", "56", css.fontSizes, "10, plus print"],
  ["Distinct box shadows", "68", css.boxShadows, "10"],
  ["Distinct `max-width` breakpoints", "9", css.breakpoints, "3"],
  ["Stylesheets that style buttons", "7", css.buttonStylesheets, "0"],
  ["Raw `<button>` elements", "38", tsx.rawButtons, "0, plus exceptions"],
  ["Raw `<input>` and `<textarea>` elements", "12", tsx.rawInputs, "0, plus exceptions"],
  ["Of those, listed in `ui-exceptions.json`", "–", raw.listed, "all of them"],
  ["Library adoption", "0%", percent(tsx.adoption), "100%, minus exceptions"],
  ["Raw values the style lint finds", "–", total, "0"],
];
console.log(["## Design system report", "", "| In `app/` | Start | Now | 1.0 target |", "| --- | --- | --- | --- |", ...rows.map((row) => `| ${row.join(" | ")} |`)].join("\n"));

const budgetFile = Bun.file(budgetPath);
const isFirstRun = !(await budgetFile.exists());
const budget: Record<string, number> = isFirstRun ? {} : await budgetFile.json();

if (mode === "--check" || (mode === "--update" && !isFirstRun)) {
  const over = compareBudget(rawValues, budget);
  if (over.length) {
    console.error(`\nNew raw values. Use the tokens in packages/ui/src/tokens/tokens.css instead:\n${over.map((line) => `- ${line}`).join("\n")}`);
    console.error("\nTo list them: bunx stylelint <file>");
    process.exit(1);
  }
}
if (mode === "--check" && raw.unused.length) {
  console.error(`\nThese raw elements are gone. Take them out of ui-exceptions.json:\n${raw.unused.map((line) => `- ${line}`).join("\n")}`);
  process.exit(1);
}
if (mode === "--update") {
  const kept = Object.fromEntries(Object.entries(rawValues).filter(([, count]) => count > 0));
  await Bun.write(budgetPath, `${JSON.stringify(kept, null, 2)}\n`);
  console.log(`\nSaved ui-budget.json: ${total} raw values allowed.`);
}
