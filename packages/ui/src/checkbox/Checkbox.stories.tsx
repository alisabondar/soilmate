import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Checkbox } from "./Checkbox";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Checkbox> = { title: "Checkbox", component: Checkbox };
export default meta;

type Story = StoryObj<typeof Checkbox>;

function Demo({ start = false, label = "Tomatoes" }: { start?: boolean; label?: string }) {
  const [checked, setChecked] = useState(start);
  return <Checkbox checked={checked} onCheckedChange={setChecked} label={label} />;
}

export const Default: Story = {
  parameters: code(`
const [checked, setChecked] = useState(false);

<Checkbox checked={checked} onCheckedChange={setChecked} label="Tomatoes" />
`),
  render: () => <Demo />,
};
export const Checked: Story = { render: () => <Demo start /> };
export const LongLabel: Story = {
  render: () => <div style={{ width: 180 }}><Demo label="Leave room for a path between the beds" /></div>,
};
export const WithExtra: Story = {
  parameters: code(`
const [checked, setChecked] = useState(true);

<Checkbox checked={checked} onCheckedChange={setChecked} label="Basil">
  <span>4 plants</span>
</Checkbox>
`),
  render: () => <Checkbox checked onCheckedChange={() => {}} label="Basil"><span>4 plants</span></Checkbox>,
};
