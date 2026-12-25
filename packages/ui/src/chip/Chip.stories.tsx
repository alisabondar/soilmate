import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Chip } from "./Chip";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Chip> = { title: "Chip", component: Chip };
export default meta;

type Story = StoryObj<typeof Chip>;

export const Default: Story = {
  parameters: code(`
<Chip onClick={ask}>When do I plant garlic?</Chip>
`),
  render: () => <Chip>When do I plant garlic?</Chip>,
};

function ToggleDemo() {
  const [selected, setSelected] = useState(false);
  return <Chip selected={selected} onClick={() => setSelected(!selected)}>Seeds saved</Chip>;
}
export const Toggle: Story = {
  parameters: code(`
const [selected, setSelected] = useState(false);

<Chip selected={selected} onClick={() => setSelected(!selected)}>Seeds saved</Chip>
`),
  render: () => <ToggleDemo />,
};
export const Selected: Story = { render: () => <Chip selected>Seeds saved</Chip> };

export const Wrapping: Story = {
  render: () => <div style={{ width: 180 }}><Chip>What can I plant after the tomatoes are finished?</Chip></div>,
};
