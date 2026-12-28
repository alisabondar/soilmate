import type { Meta, StoryObj } from "@storybook/react-vite";
import { Play } from "lucide-react";
import { IconButton } from "./IconButton";
import { code } from "../../.storybook/code";

const meta: Meta<typeof IconButton> = { title: "IconButton", component: IconButton };
export default meta;

export const Default: StoryObj<typeof IconButton> = {
  parameters: code(`
<IconButton label="Play the season" onClick={play}>
  <Play size={18} aria-hidden="true" />
</IconButton>
`),
  args: { label: "Play the season", children: <Play size={18} aria-hidden="true" /> },
};

export const OnGarden: StoryObj<typeof IconButton> = { ...Default, parameters: { ...Default.parameters, surface: "garden" } };
