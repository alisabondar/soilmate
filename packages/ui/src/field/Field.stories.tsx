import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Checkbox } from "../checkbox/Checkbox";
import { Input } from "../input/Input";
import { SegmentedControl } from "../segmented-control/SegmentedControl";
import { Textarea } from "../textarea/Textarea";
import { Field, FieldGroup } from "./Field";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Field> = { title: "Field", component: Field, subcomponents: { FieldGroup } };
export default meta;

type Story = StoryObj<typeof Field>;

export const Default: Story = {
  parameters: code(`
<Field label="ZIP Code" required>
  <Input placeholder="e.g. 80205" inputMode="numeric" />
</Field>
`),
  render: () => <Field label="ZIP Code" required><Input placeholder="e.g. 80205" inputMode="numeric" /></Field>,
};

export const WithHint: Story = {
  render: () => <Field label="ZIP Code" hint="Sets your frost dates."><Input /></Field>,
};

export const WithError: Story = {
  parameters: code(`
<Field label="ZIP Code" required hint="Sets your frost dates." error="Enter a 5-digit ZIP code">
  <Input defaultValue="802" />
</Field>
`),
  render: () => (
    <Field label="ZIP Code" required hint="Sets your frost dates." error="Enter a 5-digit ZIP code">
      <Input defaultValue="802" />
    </Field>
  ),
};

export const MultiLine: Story = {
  parameters: code(`
<Field label="Anything else?">
  <Textarea placeholder="Lots of herbs, please" />
</Field>
`),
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

function GroupDemo() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <FieldGroup label="What do you want to grow?" required hint="Pick any." error={chosen.length ? undefined : "Pick at least one"}>
      {["Vegetables", "Herbs", "Flowers"].map((name) => (
        <Checkbox
          key={name}
          label={name}
          checked={chosen.includes(name)}
          onCheckedChange={(on) => setChosen(on ? [...chosen, name] : chosen.filter((item) => item !== name))}
        />
      ))}
    </FieldGroup>
  );
}
/** Several controls that answer one question. */
export const Group: Story = {
  parameters: code(`
const [herbs, setHerbs] = useState(false);
const [flowers, setFlowers] = useState(false);

<FieldGroup
  label="What do you want to grow?"
  required
  hint="Pick any."
  error={herbs || flowers ? undefined : "Pick at least one"}
>
  <Checkbox label="Herbs" checked={herbs} onCheckedChange={setHerbs} />
  <Checkbox label="Flowers" checked={flowers} onCheckedChange={setFlowers} />
</FieldGroup>
`),
  render: () => <GroupDemo />,
};

export const Segmented: Story = {
  render: () => (
    <Field label="Amount" error="Pick one">
      <SegmentedControl label="Amount" value="starter" onValueChange={() => {}} options={[{ value: "starter", label: "Starter" }, { value: "ambitious", label: "Ambitious" }]} />
    </Field>
  ),
};
