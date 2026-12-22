import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button";
import { Card } from "./Card";

const meta: Meta<typeof Card> = { title: "Card", component: Card, parameters: { surface: "cloth" } };
export default meta;

type Story = StoryObj<typeof Card>;
const content = <><p>Two raised beds, planted for spring.</p><Button variant="secondary">Open</Button></>;

export const Sheet: Story = { render: () => <Card variant="sheet">{content}</Card> };
export const Box: Story = { render: () => <Card>{content}</Card> };
export const Item: Story = { render: () => <Card variant="item">{content}</Card> };
export const AsLink: Story = { render: () => <Card variant="item" asChild><a href="#album">Spring beds</a></Card> };
