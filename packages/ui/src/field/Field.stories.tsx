import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "../input/Input";
import { Textarea } from "../textarea/Textarea";
import { Field } from "./Field";

const meta: Meta<typeof Field> = { title: "Field", component: Field };
export default meta;

type Story = StoryObj<typeof Field>;

export const Default: Story = {
  render: () => <Field label="ZIP Code" required><Input placeholder="e.g. 80205" inputMode="numeric" /></Field>,
};

export const WithHint: Story = {
  render: () => <Field label="ZIP Code" hint="Sets your frost dates."><Input /></Field>,
};

export const WithError: Story = {
  render: () => (
    <Field label="ZIP Code" required hint="Sets your frost dates." error="Enter a 5-digit ZIP code">
      <Input defaultValue="802" />
    </Field>
  ),
};

export const MultiLine: Story = {
  render: () => <Field label="Anything else?"><Textarea placeholder="Lots of herbs, please" /></Field>,
};

export const TwoFields: Story = {
  render: () => (
    <>
      <Field label="Width (feet)"><Input type="number" defaultValue={4} /></Field>
      <Field label="Length (feet)"><Input type="number" defaultValue={8} /></Field>
    </>
  ),
};

export const LongError: Story = {
  render: () => (
    <div style={{ width: 200 }}>
      <Field label="Width of the bed in feet, measured inside the frame" error="Enter a width between 1 and 100 feet, or leave this bed out of the plan">
        <Input type="number" />
      </Field>
    </div>
  ),
};
