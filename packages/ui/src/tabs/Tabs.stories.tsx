import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button";
import { Tabs } from "./index";
import { TabsList, TabsPanel, TabsRoot, TabsStatic, TabsTab } from "./Tabs";
import { code } from "../../.storybook/code";

const meta: Meta = { title: "Tabs", component: TabsRoot, subcomponents: { "Tabs.List": TabsList, "Tabs.Tab": TabsTab, "Tabs.Panel": TabsPanel, "Tabs.Static": TabsStatic } };
export default meta;

type Story = StoryObj;

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

const NOTES = ["Watering", "Pests", "Harvest"];

function Notes({ names = NOTES, end, overflow }: { names?: string[]; end?: React.ReactNode; overflow?: "wrap" | "scroll" }) {
  return (
    <Tabs.Root defaultValue={slug(names[0])}>
      <Tabs.List label="Garden notes" end={end} overflow={overflow}>
        {names.map((name) => <Tabs.Tab key={name} value={slug(name)}>{name}</Tabs.Tab>)}
      </Tabs.List>
      {names.map((name) => <Tabs.Panel key={name} value={slug(name)}><p>What to know about {name.toLowerCase()}.</p></Tabs.Panel>)}
    </Tabs.Root>
  );
}

export const Default: Story = {
  parameters: code(`
<Tabs.Root defaultValue="watering">
  <Tabs.List label="Garden notes">
    <Tabs.Tab value="watering">Watering</Tabs.Tab>
    <Tabs.Tab value="pests">Pests</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="watering"><p>What to know about watering.</p></Tabs.Panel>
  <Tabs.Panel value="pests"><p>What to know about pests.</p></Tabs.Panel>
</Tabs.Root>
`),
  render: () => <Notes />,
};
export const OnCloth: Story = { parameters: { surface: "cloth" }, render: () => <Notes /> };
export const ManyTabs: Story = {
  render: () => <Notes overflow="scroll" names={Array.from({ length: 12 }, (_, index) => `Raised bed ${index + 1}`)} />,
};
export const WithEnd: Story = {
  parameters: { surface: "cloth" },
  render: () => <Notes end={<Button size="sm" variant="secondary">Edit beds</Button>} />,
};
/** Long names wrap inside their tabs, so every tab still touches the panel, unless they're asked to scroll. */
export const Wrapping: Story = { render: () => <Notes names={["Shopping list", "Neighbors", "Tips", "Crop rotation"]} /> };
/** One garden bed has nothing to switch between, but keeps the same shape. */
export const Static: Story = {
  parameters: { surface: "cloth", ...code(`
<Tabs.Static title="Raised bed 1" end={<Button size="sm" variant="secondary">Edit beds</Button>}>
  <p>One bed, planted for spring.</p>
</Tabs.Static>
`) },
  render: () => <Tabs.Static title="Raised bed 1" end={<Button size="sm" variant="secondary">Edit beds</Button>}><p>One bed, planted for spring.</p></Tabs.Static>,
};
