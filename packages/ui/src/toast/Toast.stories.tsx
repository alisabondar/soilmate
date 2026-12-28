import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button";
import { Toast, ToastList } from "./Toast";
import { code } from "../../.storybook/code";

// Toasts sit in a corner of the window, so on the docs page each example gets a window of its own.
const meta: Meta<typeof Toast> = { title: "Toast", component: Toast, subcomponents: { ToastList }, parameters: { docs: { story: { inline: false, height: "280px" } } } };
export default meta;

type Story = StoryObj<typeof Toast>;

export const Tones: Story = {
  parameters: code(`
<ToastList>
  <Toast>+10 XP</Toast>
  <Toast tone="highlight">Level 3: Seedling Sitter</Toast>
  <Toast tone="success">Badge: First harvest</Toast>
  <Toast tone="notice">This garden couldn’t be saved.</Toast>
</ToastList>
`),
  render: () => (
    <ToastList>
      <Toast>+10 XP</Toast>
      <Toast tone="highlight">Level 3: Seedling Sitter</Toast>
      <Toast tone="success">Badge: First harvest</Toast>
      <Toast tone="notice">This garden couldn’t be saved, because this browser’s storage is full.</Toast>
    </ToastList>
  ),
};

function OverButtonDemo() {
  const [presses, setPresses] = useState(0);
  return (
    <>
      <div style={{ position: "fixed", right: 16, bottom: 16 }}>
        <Button size="lg" onClick={() => setPresses(presses + 1)}>Add another raised bed. Pressed {presses}</Button>
      </div>
      <ToastList>{presses > 0 ? null : <Toast>+10 XP</Toast>}</ToastList>
    </>
  );
}
export const OverButton: Story = { render: () => <OverButtonDemo /> };

function AddingDemo() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button onClick={() => setShown(true)}>Stamp a card</Button>
      <ToastList>{shown ? <Toast>+10 XP</Toast> : null}</ToastList>
    </>
  );
}
export const Adding: Story = {
  parameters: code(`
const [shown, setShown] = useState(false);

<Button onClick={() => setShown(true)}>Stamp a card</Button>
<ToastList>{shown ? <Toast>+10 XP</Toast> : null}</ToastList>
`),
  render: () => <AddingDemo />,
};
