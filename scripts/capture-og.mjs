// Captures the link-preview image (app/opengraph-image.jpg, 1200 x 630) from a running SoilMate.
// Use a production server so no dev overlay shows up in the picture:
//   bun run build && bun run start -- --port 3200      # in one terminal
//   node scripts/capture-og.mjs http://localhost:3200/  # in another; then stop the server
// A fresh browser profile is used, so the header shows a new visitor's level and no saved albums.
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://localhost:3000/";
const out = fileURLToPath(new URL("../app/opengraph-image.jpg", import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle" });
  // Rosie in the header must be drawn before the shot, and the pixel font loaded.
  await page.locator("a.logo img.rosie").evaluate((img) => img.decode());
  await page.evaluate(() => document.fonts.ready);
  // The header is sticky: scrolling past the hero's top padding keeps the whole header (and Rosie)
  // in the picture while bringing the hero's "Start planning" button inside the 630 px frame.
  await page.evaluate(() => window.scrollTo(0, 40));
  await page.waitForTimeout(300);
  await page.screenshot({ path: out, type: "jpeg", quality: 90 });
  console.log(`wrote ${out}`);
} finally {
  await browser.close();
}
