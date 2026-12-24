import { expect, test } from "@playwright/test";
import { STATES } from "./states";

/** Runs in the browser. Layers rank in the order the page first names them, whichever file that's in. */
function layerOrder(): string[] {
  const names: string[] = [];
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) {
      if (rule instanceof CSSLayerStatementRule) names.push(...rule.nameList);
      if (rule instanceof CSSLayerBlockRule) names.push(rule.name);
    }
  }
  return [...new Set(names)];
}

// This needs the built app: development splits the stylesheets up differently.
for (const name of ["home", "planner-1", "loading", "results", "albums"]) {
  test(`the layers rank in the right order: ${name}`, async ({ page }) => {
    await STATES[name](page);
    expect(await page.evaluate(layerOrder)).toEqual(["base", "legacy", "ui", "app"]);
  });
}
