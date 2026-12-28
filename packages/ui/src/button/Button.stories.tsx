import type { Meta, StoryObj } from "@storybook/react-vite";
import { Leaf } from "lucide-react";
import { useState } from "react";
import { Button, type ButtonProps } from "./Button";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Button> = { title: "Button", component: Button };
export default meta;

type Story = StoryObj<typeof Button>;

const PAPER_LOOKS: ButtonProps[] = [
  { variant: "primary", children: "Start planning" },
  { variant: "primary", tone: "gold", children: "Ask" },
  { variant: "secondary", children: "Shuffle" },
  { variant: "quiet", children: "Duplicate" },
  { variant: "quiet", tone: "danger", children: "Remove" },
  { variant: "text", children: "Change" },
  { variant: "text", tone: "danger", children: "Remove" },
];

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--sm-space-5)", marginBottom: "var(--sm-space-6)" } as const;

export const AllLooks: Story = {
  parameters: code(`
<Button size="lg">Start planning</Button>
<Button tone="gold">Ask</Button>
<Button variant="secondary">Shuffle</Button>
<Button variant="quiet" size="sm">Duplicate</Button>
<Button variant="quiet" tone="danger">Remove</Button>
<Button variant="text">Change</Button>
<Button variant="text" tone="danger">Remove</Button>
`),
  render: () => (
    <>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} style={row}>
          {PAPER_LOOKS.map((look, index) => <Button key={index} {...look} size={size} />)}
        </div>
      ))}
    </>
  ),
};

export const OnCloth: Story = {
  parameters: { surface: "cloth", ...code(`
<Button asChild><a href="/planner">Start planning</a></Button>
<Button variant="secondary">Print</Button>
<Button variant="ghost">See what you get</Button>
`) },
  render: () => (
    <div style={row}>
      <Button>Start planning</Button>
      <Button variant="secondary">Print</Button>
      <Button variant="ghost">See what you get</Button>
    </div>
  ),
};

export const WithIcon: Story = {
  render: () => <Button><Leaf size={17} aria-hidden="true" />Start over</Button>,
};

export const AsLink: Story = {
  render: () => <Button asChild><a href="#planner">Start planning</a></Button>,
};

export const LongLabel: Story = {
  render: () => (
    <div style={{ width: 200 }}>
      <Button>Start planning a much bigger garden for the whole neighborhood</Button>
    </div>
  ),
};

function DisabledDemo() {
  const [presses, setPresses] = useState(0);
  return (
    <div style={row}>
      <Button disabled onClick={() => setPresses(presses + 1)}>Planning…</Button>
      <Button variant="secondary" disabled>Shuffle</Button>
      <output>Pressed {presses}</output>
    </div>
  );
}

export const Disabled: Story = { render: () => <DisabledDemo /> };

function InFormDemo() {
  const [submits, setSubmits] = useState(0);
  return (
    <form style={row} onSubmit={(event) => { event.preventDefault(); setSubmits(submits + 1); }}>
      <Button variant="secondary">Back</Button>
      <Button type="submit">Next</Button>
      <output>Submitted {submits}</output>
    </form>
  );
}

export const InForm: Story = { render: () => <InFormDemo /> };
