// Keeps raw values out of the CSS: colors, sizes and shadows come from packages/ui/src/tokens/tokens.css.
// Existing files are held to their count in ui-budget.json, which only goes down (`bun run ui:report`).
const config = {
  plugins: ["stylelint-declaration-strict-value"],
  rules: {
    "color-no-hex": true,
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla"],
    "scale-unlimited/declaration-strict-value": [
      ["/color$/", "background", "fill", "stroke", "font-size", "border-radius", "box-shadow", "z-index"],
      // Highlight and HighlightText are the reader's own colors, for high-contrast mode.
      { ignoreValues: ["transparent", "inherit", "currentColor", "none", "0", "50%", "Highlight", "HighlightText"] },
    ],
    "media-feature-name-value-allowed-list": { "max-width": ["560px", "760px", "980px"] },
  },
  overrides: [
    {
      // The one place raw values belong.
      files: ["packages/ui/src/tokens/tokens.css"],
      rules: {
        "color-no-hex": null,
        "function-disallowed-list": null,
        "scale-unlimited/declaration-strict-value": null,
        "media-feature-name-value-allowed-list": null,
      },
    },
    {
      // Pixel art and drawings keep their own colors, but not their own type sizes, corners or stacking.
      files: ["**/*.art.css"],
      rules: {
        "color-no-hex": null,
        "function-disallowed-list": null,
        "scale-unlimited/declaration-strict-value": [["font-size", "border-radius", "z-index"], { ignoreValues: ["inherit", "0", "50%"] }],
      },
    },
  ],
};

export default config;
