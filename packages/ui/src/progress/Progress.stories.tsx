import type { Meta, StoryObj } from "@storybook/react-vite";
import { Progress } from "./Progress";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Progress> = { title: "Progress", component: Progress };
export default meta;

type Story = StoryObj<typeof Progress>;

export const Small: Story = {
  parameters: code(`
<Progress label="Progress to level 4" value={40} size="sm" />
`),
  args: { label: "Progress to level 4", value: 40, size: "sm" },
};
export const Medium: Story = {
  parameters: code(`
<Progress label="Cards stamped" value={75} />
`),
  args: { label: "Cards stamped", value: 75 },
};

/** Values that can't be right are brought into range. */
export const OddValues: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "var(--sm-space-4)" }}>
      <Progress label="below" value={-5} />
      <Progress label="above" value={140} />
      <Progress label="not a number" value={NaN} />
      <Progress label="fraction" value={42.4} />
    </div>
  ),
};
