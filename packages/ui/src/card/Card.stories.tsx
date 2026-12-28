import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button";
import { Card } from "./Card";
import { code } from "../../.storybook/code";

const meta: Meta<typeof Card> = { title: "Card", component: Card, parameters: { surface: "cloth" } };
export default meta;

type Story = StoryObj<typeof Card>;
const content = <><p>Two raised beds, planted for spring.</p><Button variant="secondary">Open</Button></>;

export const Sheet: Story = {
  parameters: code(`
<Card variant="sheet">
  <p>Two raised beds, planted for spring.</p>
  <Button variant="secondary">Open</Button>
</Card>
`),
  render: () => <Card variant="sheet">{content}</Card>,
};
export const Box: Story = {
  parameters: code(`
<Card>
  <p>Two raised beds, planted for spring.</p>
  <Button variant="secondary">Open</Button>
</Card>
`),
  render: () => <Card>{content}</Card>,
};
export const Item: Story = {
  parameters: code(`
<Card variant="item">
  <p>Two raised beds, planted for spring.</p>
  <Button variant="secondary">Open</Button>
</Card>
`),
  render: () => <Card variant="item">{content}</Card>,
};
export const AsLink: Story = { render: () => <Card variant="item" asChild><a href="#album">Spring beds</a></Card> };
