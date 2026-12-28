import type { Preview } from "@storybook/react-vite";
import "../src/tokens/tokens.css";
import "@fontsource/jersey-15/latin.css";
import "./preview.css";

const preview: Preview = {
  parameters: { layout: "fullscreen", surface: "paper" },
  decorators: [
    (Story, { parameters }) => (
      <div className={`story-surface is-${parameters.surface}`}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
