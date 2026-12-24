import { expect, test } from "@playwright/test";
import { STATES } from "./states";

// Phones, both sides of each breakpoint, and the half-width windows between them.
const WIDTHS = [320, 390, 560, 600, 760, 800, 980, 1024, 1280];

/** Runs in the browser. What sticks out of the page, and which controls cut off their own text. */
function findOverflow(): string[] {
  const problems: string[] = [];
  if (document.documentElement.scrollWidth > window.innerWidth) problems.push("the page is too wide");
  for (const element of document.querySelectorAll<HTMLElement>("a, button, [role=combobox], [role=tab], [role=radio], th, td")) {
    if (!element.offsetWidth || getComputedStyle(element).overflowX === "visible") continue;
    if (element.scrollWidth > element.clientWidth + 1) problems.push(`"${element.textContent?.trim().slice(0, 40)}" is cut off`);
  }
  return problems;
}

// Text is a little wider on Linux, enough to push this one over.
const LINUX = process.platform === "linux" ? ["390px: the page is too wide"] : [];

/** Problems from before V3. Each goes when its page moves to the design system, and this list may only shrink. */
const KNOWN: Record<string, string[]> = {
  "planner-3": ["320px: the page is too wide"],
  "planner-chosen": ["320px: the page is too wide"],
  "results-error": ["320px: the page is too wide", ...LINUX],
  "results-empty": ["320px: the page is too wide", ...LINUX],
  "results": ["320px: the page is too wide", "600px: the page is too wide"],
  "results-layout": ["320px: the page is too wide", "600px: the page is too wide"],
  "results-busy": ["320px: the page is too wide"],
};

for (const [name, open] of Object.entries(STATES)) {
  test(`everything fits at every width: ${name}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"));
    await open(page);
    // Some old buttons animate their padding, so without this they're measured on the way.
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    const problems: string[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      // The drawn garden measures its box, then redraws.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      let found = await page.evaluate(findOverflow);
      if (found.length) {
        // On a busy machine that redraw can come late. A real problem is still there a moment later.
        await page.waitForTimeout(250);
        found = await page.evaluate(findOverflow);
      }
      problems.push(...found.map((problem) => `${width}px: ${problem}`));
    }
    expect(problems).toEqual(KNOWN[name] ?? []);
  });
}
