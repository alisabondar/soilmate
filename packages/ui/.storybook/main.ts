import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../docs/*.mdx", "../src/**/*.mdx", "../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  storySorts: [{ order: ["Introduction", "Tokens", "*", "Contributing", "Changelog"] }],
  framework: "@storybook/react-vite",
  core: { disableTelemetry: true, disableProjectJson: true },
};

export default config;
