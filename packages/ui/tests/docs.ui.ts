import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

interface Entry { id: string; title: string; type: "story" | "docs"; tags: string[] }

const entries = Object.values((JSON.parse(readFileSync("packages/ui/storybook-static/index.json", "utf8")) as { entries: Record<string, Entry> }).entries);
const docs = entries.filter(({ type }) => type === "docs");
const known = new Set(entries.map(({ id }) => id));
const GUIDES = ["Introduction", "Tokens", "Contributing", "Changelog"];

async function openDocs(page: Page, id: string) {
  await page.goto(`/iframe.html?id=${id}&viewMode=docs`);
  const content = page.locator(".sbdocs-content");
  await content.locator("h1").first().waitFor();
  return content;
}

test("every component has a written page, and so do the guides", () => {
  expect(docs.filter(({ tags }) => tags.includes("autodocs")).map(({ title }) => title)).toEqual([]);
  const written = docs.map(({ title }) => title);
  const components = new Set(entries.filter(({ type }) => type === "story").map(({ title }) => title));
  expect([...components, ...GUIDES].filter((title) => !written.includes(title))).toEqual([]);
});

test("the introduction comes first, and the changelog last", () => {
  const order = [...new Set(entries.map(({ title }) => title))];
  expect([...order.slice(0, 2), ...order.slice(-2)]).toEqual(GUIDES);
});

for (const { id, title } of docs.filter((page) => !GUIDES.includes(page.title))) {
  test(`${title}: says when to use it, when not to, how the keyboard works, and its options`, async ({ page }) => {
    const headings = await (await openDocs(page, id)).locator("h2").allTextContents();
    expect(headings).toEqual(["When to use it", "When not to", "Keyboard", "Options"]);
  });
}

for (const { id, title } of docs.filter((page) => !GUIDES.includes(page.title))) {
  test(`${title}: every example's code can be copied into the app`, async ({ page }) => {
    const content = await openDocs(page, id);
    const switches = content.getByRole("switch", { name: "Show code" });
    await switches.first().waitFor();
    const total = await switches.count();
    // An open one is called "Hide code", so the first is always the next to open.
    for (let left = total; left > 0; left--) await switches.first().click();
    await expect(content.locator("pre")).toHaveCount(total);
    const samples = await content.locator("pre").allInnerTexts();
    // The story's own workings, instead of the component.
    for (const sample of samples) {
      expect(sample).toMatch(/^(<|const \[)/);
      expect(sample).not.toMatch(/render:|args|Demo|<Notes/);
    }
  });
}

for (const { id, title } of docs) {
  test(`${title}: the page works, and fits a phone`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(String(error)));
    page.on("response", (response) => { if (response.status() >= 400) problems.push(response.url()); });
    await page.setViewportSize({ width: 390, height: 800 });
    const content = await openDocs(page, id);
    await page.waitForLoadState("networkidle");
    await expect(content.locator(".sb-errordisplay, .docblock-emptyblock")).toHaveCount(0);
    expect(await content.innerText(), "a table that didn't turn into one").not.toContain("|--");
    const links = await content.locator('a[href*="path=/"]').evaluateAll((found) => found.map((link) => link.getAttribute("href")!));
    expect(links.filter((href) => !known.has(href.split("path=/")[1].split("/")[1]))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(problems).toEqual([]);
  });
}
