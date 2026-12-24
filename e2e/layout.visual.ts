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
  // A word split over two lines reads as two words. A hyphen is a fair place to split.
  for (const control of document.querySelectorAll<HTMLElement>("a, button, [role=tab], [role=radio]")) {
    if (!control.checkVisibility()) continue;
    const texts = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      for (const word of text.data.matchAll(/[^\s-]+/g)) {
        const range = document.createRange();
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        const lines = new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top)));
        if (lines.size > 1) problems.push(`"${word[0]}" is split over two lines`);
      }
    }
  }
  // Every bed's tab is in sight, so nobody has to guess there are more.
  for (const tabs of document.querySelectorAll<HTMLElement>("[role=tablist]")) {
    if (tabs.scrollWidth > tabs.clientWidth + 1) problems.push(`the last tab of "${tabs.textContent?.slice(0, 40)}" is cut off`);
    // All on one row, touching the page they open.
    const bottoms = [...tabs.children].map((tab) => Math.round(tab.getBoundingClientRect().bottom));
    if (new Set(bottoms).size > 1) problems.push(`the tabs of "${tabs.textContent?.slice(0, 40)}" are on two rows`);
  }
  for (const table of document.querySelectorAll("table")) {
    const box = table.parentElement!;
    if (box.scrollWidth > box.clientWidth + 1) problems.push(`the table "${table.getAttribute("aria-label")}" is cut off`);
  }
  // In the Layout view each name stays inside its own patch, clear of the next one. It may touch the dashed line.
  for (const label of document.querySelectorAll<HTMLElement>(".zone-card-chip")) {
    const patch = label.parentElement!.getBoundingClientRect();
    const { left, right, top, bottom, width } = label.getBoundingClientRect();
    if (width && (left < patch.left - 3 || right > patch.right + 3 || top < patch.top - 1 || bottom > patch.bottom + 1)) {
      problems.push(`"${label.textContent}" sticks out of its patch`);
    }
  }
  return problems;
}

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
    expect(problems).toEqual([]);
  });
}

test("one album to a row fills the page's sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await STATES.albums(page);
  const [list, item] = await page.evaluate(() => [".album-shelf-list", ".album-shelf-item"].map((name) => document.querySelector(name)!.getBoundingClientRect().width));
  expect(item).toBe(list);
});
