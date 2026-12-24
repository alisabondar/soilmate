import { defineConfig, devices } from "@playwright/test";

const PORT = 3101;

// Screenshots of every page, compared pixel for pixel with the reference images. They use a
// production build, because the dev server draws its own badge on the page.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.visual.ts",
  // Its own folder, so this can run beside the end-to-end tests.
  outputDir: "./test-results-visual",
  timeout: 60_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      stylePath: "./e2e/visual.css",
      // Zero on purpose: the defaults would let small color changes through.
      threshold: 0,
      maxDiffPixels: 0,
    },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    locale: "en-US",
    timezoneId: "America/Denver",
    contextOptions: { reducedMotion: "reduce" },
    // Redraws whole areas instead of patching them, so soft edges come out the same every time.
    launchOptions: { args: ["--disable-partial-raster"] },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "bun run build:visual && bun run start:visual",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
