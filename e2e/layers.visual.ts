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

/** Runs in the browser. Puts the page's stylesheets in the opposite order, and lists the elements that look different. */
async function reverseStylesheets(): Promise<{ stylesheets: number; changed: string[] }> {
  const elements = [...document.body.querySelectorAll("*")];
  const readStyles = () => {
    // Lays the page out afresh: Chrome can otherwise report a centered box's margins as 0.
    document.body.style.display = "none";
    void document.body.offsetHeight;
    document.body.style.display = "";
    return elements.map((element) => [null, "::before", "::after"].flatMap((part) => {
      const style = getComputedStyle(element, part);
      return [...style].map((property) => `${property}${part ?? ""}: ${style.getPropertyValue(property)}`);
    }));
  };

  const before = readStyles();
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")].reverse();
  const copies = links.map((link) => link.cloneNode() as HTMLLinkElement);
  const loaded = copies.map((copy) => new Promise((done) => copy.addEventListener("load", done)));
  document.head.append(...copies);
  await Promise.all(loaded);
  links.forEach((link) => link.remove());
  const after = readStyles();

  const changed = elements.flatMap((element, index) => {
    // A message can leave the page in the meantime.
    if (!element.isConnected) return [];
    const now = new Set(after[index]);
    const different = before[index].filter((line) => !now.has(line)).map((line) => line.split(": ")[0]);
    return different.length ? [`${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}: ${[...new Set(different)].slice(0, 6).join(", ")}`] : [];
  });
  return { stylesheets: copies.length, changed: [...new Set(changed)] };
}

// Next decides which stylesheet loads first, and it isn't the same after clicking through the app.
for (const [name, open] of Object.entries(STATES)) {
  test(`the page looks the same whichever stylesheet loads first: ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
    await open(page);
    // The list of messages shrinks as each one leaves, so it takes no room here.
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important; } .progress-toasts { display: none !important; }" });
    // Away from any button, which would look hovered.
    await page.mouse.move(0, 0);
    const { stylesheets, changed } = await page.evaluate(reverseStylesheets);
    expect(stylesheets).toBeGreaterThan(1);
    expect(changed).toEqual([]);
  });
}
