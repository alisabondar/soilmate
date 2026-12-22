import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button";
import { Tabs } from "./index";

const meta: Meta = { title: "Tabs" };
export default meta;

type Story = StoryObj;

const slug = (name: string) => name.toLowerCase().replaceAll(" ", "-");

const NOTES = ["Watering", "Pests", "Harvest"];

function Notes({ names = NOTES, end }: { names?: string[]; end?: React.ReactNode }) {
  return (
    <Tabs.Root defaultValue={slug(names[0])}>
      <Tabs.List label="Garden notes" end={end}>
        {names.map((name) => <Tabs.Tab key={name} value={slug(name)}>{name}</Tabs.Tab>)}
      </Tabs.List>
      {names.map((name) => <Tabs.Panel key={name} value={slug(name)}><p>What to know about {name.toLowerCase()}.</p></Tabs.Panel>)}
    </Tabs.Root>
  );
}

export const Default: Story = { render: () => <Notes /> };
export const OnCloth: Story = { parameters: { surface: "cloth" }, render: () => <Notes /> };
export const ManyTabs: Story = {
  render: () => <Notes names={Array.from({ length: 12 }, (_, index) => `Raised bed ${index + 1}`)} />,
};
export const WithEnd: Story = {
  parameters: { surface: "cloth" },
  render: () => <Notes end={<Button size="sm" variant="secondary">Edit beds</Button>} />,
};
