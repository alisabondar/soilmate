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
    expect(await page.evaluate(layerOrder)).toEqual(["base", "ui", "app"]);
  });
}

/** Runs in the browser. Every style of every element, with its parts drawn before and after it. */
function readStyles(): [string, string][] {
  // Lays the page out afresh: Chrome can otherwise report a centered box's margins as 0.
  document.body.style.display = "none";
  void document.body.offsetHeight;
  document.body.style.display = "";
  return [...document.body.querySelectorAll("*")].map((element) => {
    const styles = [null, "::before", "::after"].map((part) => {
      const style = getComputedStyle(element, part);
      return [...style].map((property) => `${property}: ${style.getPropertyValue(property)}`).join("\n");
    });
    return [`${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`, styles.join("\n")];
  });
}

/** Runs in the browser. Puts the page's stylesheets in the opposite order. */
async function reverseStylesheets(): Promise<number> {
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")].reverse();
  const copies = links.map((link) => link.cloneNode() as HTMLLinkElement);
  const loaded = copies.map((copy) => new Promise((done) => copy.addEventListener("load", done)));
  document.head.append(...copies);
  await Promise.all(loaded);
  links.forEach((link) => link.remove());
  return copies.length;
}

// Next decides which stylesheet loads first, and it isn't the same after clicking through the app.
for (const [name, open] of Object.entries(STATES)) {
  test(`the page looks the same whichever stylesheet loads first: ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
    await open(page);
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; }" });
    // Away from any button, which would look hovered.
    await page.mouse.move(0, 0);
    const before = await page.evaluate(readStyles);
    expect(await page.evaluate(reverseStylesheets)).toBeGreaterThan(1);
    const after = await page.evaluate(readStyles);
    const changed = before.flatMap(([element, styles], index) => {
      const now = after[index]?.[1].split("\n") ?? [];
      const different = styles.split("\n").filter((line, at) => line !== now[at]).map((line) => line.split(":")[0]);
      return different.length ? [`${element}: ${[...new Set(different)].slice(0, 6).join(", ")}`] : [];
    });
    expect([...new Set(changed)]).toEqual([]);
  });
}
