import type { Meta, StoryObj } from "@storybook/react-vite";
import { Play } from "lucide-react";
import { IconButton } from "./IconButton";

const meta: Meta<typeof IconButton> = { title: "IconButton", component: IconButton };
export default meta;

export const Default: StoryObj<typeof IconButton> = {
  args: { label: "Play the season", children: <Play size={18} aria-hidden="true" /> },
};

export const OnGarden: StoryObj<typeof IconButton> = { ...Default, parameters: { surface: "garden" } };
