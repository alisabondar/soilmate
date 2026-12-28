import { addons } from "storybook/manager-api";
import { create } from "storybook/theming";

addons.setConfig({
  theme: create({ base: "light", brandTitle: "SoilMate UI", brandUrl: "https://soilmate.dev", brandTarget: "_blank" }),
});
