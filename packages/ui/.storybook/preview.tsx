import type { Preview } from "@storybook/react-vite";
import { useLayoutEffect } from "react";
import "../src/tokens/tokens.css";
import "@fontsource/jersey-15/latin.css";
import "./preview.css";

const preview: Preview = {
  parameters: { layout: "fullscreen", surface: "paper" },
  initialGlobals: { theme: "day" },
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: {
        icon: "mirror",
        dynamicTitle: true,
        items: [{ value: "day", title: "Day", icon: "sun" }, { value: "night", title: "Night", icon: "moon" }],
      },
    },
  },
  decorators: [
    function Surface(Story, { parameters, globals }) {
      // On the whole page, as in the app, so an open list follows too.
      useLayoutEffect(() => {
        document.documentElement.dataset.theme = globals.theme;
      }, [globals.theme]);
      return (
        <div className={`story-surface is-${parameters.surface}`}>
          <Story />
        </div>
      );
    },
  ],
};

export default preview;
