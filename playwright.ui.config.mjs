import { defineConfig, devices } from "@playwright/test";

const PORT = 3102;

// Checks every component in a real browser, from the built Storybook. Run with `bun run test:ui`,
// which builds it first.
export default defineConfig({
  testDir: "./packages/ui/tests",
  testMatch: "**/*.ui.ts",
  outputDir: "./test-results-ui",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "bun packages/ui/tests/serve.ts",
    url: `http://localhost:${PORT}/index.json`,
    reuseExistingServer: false,
  },
});
