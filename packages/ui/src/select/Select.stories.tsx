import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "../field/Field";
import { Select, type SelectProps } from "./Select";

const meta: Meta<typeof Select> = { title: "Select", component: Select };
export default meta;

type Story = StoryObj<typeof Select>;

const GARDENS = [
  { value: "raised", label: "Raised beds" },
  { value: "ground", label: "In the ground" },
  { value: "pots", label: "Pots" },
];

function Demo(props: Partial<SelectProps>) {
  const [value, setValue] = useState(props.value ?? "");
  return <Select options={GARDENS} {...props} value={value} onValueChange={setValue} />;
}

export const Default: Story = { render: () => <Demo aria-label="Garden type" placeholder="Choose a garden type" /> };

export const InField: Story = {
  render: () => (
    <Field label="Garden type" required error="Choose a garden type">
      <Demo placeholder="Choose a garden type" />
    </Field>
  ),
};

export const WithDescriptions: Story = {
  render: () => (
    <Demo
      aria-label="Sunlight"
      value="full"
      options={[
        { value: "full", label: "Full sun", description: "Six hours or more of direct sun" },
        { value: "part", label: "Part shade", description: "Three to six hours" },
        { value: "shade", label: "Shade", description: "Less than three hours" },
      ]}
    />
  ),
};

export const ManyAtTheBottom: Story = {
  render: () => (
    <div style={{ display: "flex", alignItems: "end", minHeight: "calc(100vh - 48px)" }}>
      <Demo aria-label="Plant" options={Array.from({ length: 40 }, (_, index) => ({ value: `${index + 1}`, label: `Plant ${index + 1}` }))} />
    </div>
  ),
};

export const Disabled: Story = { render: () => <Demo aria-label="Garden type" value="raised" disabled /> };
