import type { Meta, StoryObj } from "@storybook/react-vite";
import { LayoutGrid, Monitor, Moon, Sprout, Sun } from "lucide-react";
import { useState } from "react";
import { SegmentedControl } from "./SegmentedControl";
import { code } from "../../.storybook/code";

const meta: Meta<typeof SegmentedControl> = { title: "SegmentedControl", component: SegmentedControl };
export default meta;

function AmountDemo() {
  const [amount, setAmount] = useState<"starter" | "ambitious">("starter");
  return (
    <SegmentedControl
      label="How much to plant"
      value={amount}
      onValueChange={setAmount}
      options={[{ value: "starter", label: "Starter" }, { value: "ambitious", label: "Ambitious" }]}
    />
  );
}

function ViewDemo() {
  const [view, setView] = useState<"season" | "layout">("season");
  return (
    <SegmentedControl
      label="View"
      value={view}
      onValueChange={setView}
      options={[
        { value: "season", label: "Season", icon: <Sprout size={15} aria-hidden="true" /> },
        { value: "layout", label: "Layout", icon: <LayoutGrid size={15} aria-hidden="true" /> },
      ]}
    />
  );
}

export const Default: StoryObj = {
  parameters: code(`
const [amount, setAmount] = useState<"starter" | "ambitious">("starter");

<SegmentedControl
  label="How much to plant"
  value={amount}
  onValueChange={setAmount}
  options={[
    { value: "starter", label: "Starter" },
    { value: "ambitious", label: "Ambitious" },
  ]}
/>
`),
  render: () => <AmountDemo />,
};
export const WithIcons: StoryObj = {
  parameters: code(`
const [view, setView] = useState<"season" | "layout">("season");

<SegmentedControl
  label="View"
  value={view}
  onValueChange={setView}
  options={[
    { value: "season", label: "Season", icon: <Sprout size={15} aria-hidden="true" /> },
    { value: "layout", label: "Layout", icon: <LayoutGrid size={15} aria-hidden="true" /> },
  ]}
/>
`),
  render: () => <ViewDemo />,
};
export const OnCloth: StoryObj = { parameters: { surface: "cloth" }, render: () => <ViewDemo /> };

export const WithExplanations: StoryObj = {
  render: () => (
    <SegmentedControl
      label="How much to plant"
      value="starter"
      onValueChange={() => {}}
      options={[
        { value: "starter", label: "Starter", title: "Household-sized amounts" },
        { value: "ambitious", label: "Ambitious", title: "Every bed planted full" },
      ]}
    />
  ),
};

export const LongLabels: StoryObj = {
  render: () => (
    <div style={{ width: 200 }}>
      <SegmentedControl
        label="Ansicht"
        value="water"
        onValueChange={() => {}}
        options={[{ value: "water", label: "Bewässerungsplan" }, { value: "pests", label: "Schädlingsbekämpfung" }]}
      />
    </div>
  ),
};

function ThemeDemo() {
  const [theme, setTheme] = useState<"day" | "night" | "device">("day");
  return (
    <SegmentedControl
      iconOnly
      label="Theme"
      value={theme}
      onValueChange={setTheme}
      options={[
        { value: "day", label: "Day", icon: <Sun size={16} aria-hidden="true" /> },
        { value: "night", label: "Night", icon: <Moon size={16} aria-hidden="true" /> },
        { value: "device", label: "Match my device", icon: <Monitor size={16} aria-hidden="true" /> },
      ]}
    />
  );
}

export const IconOnly: StoryObj = {
  parameters: code(`
const [theme, setTheme] = useState<"day" | "night" | "device">("day");

<SegmentedControl
  iconOnly
  label="Theme"
  value={theme}
  onValueChange={setTheme}
  options={[
    { value: "day", label: "Day", icon: <Sun size={16} aria-hidden="true" /> },
    { value: "night", label: "Night", icon: <Moon size={16} aria-hidden="true" /> },
    { value: "device", label: "Match my device", icon: <Monitor size={16} aria-hidden="true" /> },
  ]}
/>
`),
  render: () => <ThemeDemo />,
};
