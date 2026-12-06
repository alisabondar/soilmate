// Exports Rosie, SoilMate's radish buddy, from lib/rosie.ts to the static files the app ships:
//   public/rosie/<mood>.svg   one 32-pixel Rosie per mood
//   app/icon.svg              the 16-pixel favicon Rosie
//   app/apple-icon.png        180 x 180 iOS home-screen icon: Rosie (hello) at 160 px on cream
// Run after changing a pixel in lib/rosie.ts:
//   bun scripts/sprites/export-rosie.ts
// lib/rosie.test.ts fails until the shipped SVGs match the generator again.
// The PNG is drawn by Chromium from playwright-core (already installed for the e2e tests).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { ROSIE_MOODS, rosie, rosie16Svg, rosieSvg } from "../../lib/rosie";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CREAM = "#f3ead2"; // the app's page color (--al-page in app/theme.css)
const APPLE_SIZE = 180;
const APPLE_ROSIE = 160; // 5 x the 32-pixel grid, so every pixel stays square

const write = (path: string, contents: string | Buffer) => {
  writeFileSync(join(ROOT, path), contents);
  console.log(`wrote ${path}`);
};

mkdirSync(join(ROOT, "public/rosie"), { recursive: true });
for (const mood of ROSIE_MOODS) write(`public/rosie/${mood}.svg`, rosieSvg(rosie(32, mood), `Rosie (${mood})`));
write("app/icon.svg", rosie16Svg());

const hello = Buffer.from(rosieSvg(rosie(32, "hello"))).toString("base64");
const offset = (APPLE_SIZE - APPLE_ROSIE) / 2;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: APPLE_SIZE, height: APPLE_SIZE }, deviceScaleFactor: 1 });
  await page.setContent(
    `<body style="margin:0;background:${CREAM}">` +
      `<img src="data:image/svg+xml;base64,${hello}" width="${APPLE_ROSIE}" height="${APPLE_ROSIE}" ` +
      `style="position:absolute;left:${offset}px;top:${offset}px;image-rendering:pixelated">` +
      `</body>`,
  );
  await page.locator("img").evaluate((img: HTMLImageElement) => img.decode());
  write("app/apple-icon.png", await page.screenshot({ type: "png", omitBackground: false }));
} finally {
  await browser.close();
}
