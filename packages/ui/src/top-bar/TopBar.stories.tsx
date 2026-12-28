import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button";
import { TopBar } from "./TopBar";
import { code } from "../../.storybook/code";

const meta: Meta<typeof TopBar> = { title: "TopBar", component: TopBar, parameters: { surface: "cloth" } };
export default meta;

type Story = StoryObj<typeof TopBar>;
const home = <a href="#home" aria-label="SoilMate home">SoilMate</a>;

export const Default: Story = {
  parameters: code(`
<TopBar
  home={<a href="/" aria-label="SoilMate home">SoilMate</a>}
  badge={<span>Lv 3</span>}
  links={<a href="/albums">Your albums (3)</a>}
  action={<Button asChild size="sm"><a href="/planner">Start planning</a></Button>}
/>
`),
  args: {
    home,
    badge: <span>Lv 3</span>,
    links: <><a href="#how">How it works</a><a href="#albums">Your albums (3)</a></>,
    themeSwitch: <Button variant="quiet" size="sm">Day</Button>,
    action: <Button asChild size="sm"><a href="#planner">Start planning</a></Button>,
  },
};

export const ButtonInLinks: Story = {
  args: { home, links: <><a href="#how">How it works</a><Button asChild><a href="#planner">Start planning</a></Button></> },
};

export const Minimal: Story = {
  parameters: code(`
<TopBar home={<a href="/" aria-label="SoilMate home">SoilMate</a>} />
`),
  args: { home },
};

export const LongAction: Story = {
  args: { home, badge: <span>Lv 12</span>, action: <Button size="sm">Start planning another garden</Button> },
};
