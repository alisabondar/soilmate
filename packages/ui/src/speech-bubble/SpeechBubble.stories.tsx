import type { Meta, StoryObj } from "@storybook/react-vite";
import { Smile } from "lucide-react";
import { SpeechBubble } from "./SpeechBubble";
import { code } from "../../.storybook/code";

const meta: Meta<typeof SpeechBubble> = { title: "SpeechBubble", component: SpeechBubble };
export default meta;

type Story = StoryObj<typeof SpeechBubble>;
const avatar = <Smile size={64} aria-hidden="true" />;

export const Default: Story = {
  parameters: code(`
<SpeechBubble avatar={<Smile size={64} aria-hidden="true" />}>
  Tell me about your beds.
</SpeechBubble>
`),
  args: { avatar, children: "Tell me about your beds." },
};
export const Live: Story = { args: { avatar, live: true, children: "Two beds so far." } };
export const LongText: Story = {
  parameters: code(`
<SpeechBubble avatar={<Smile size={64} aria-hidden="true" />}>
  South-facing beds get the most sun, so put tomatoes and peppers there.
</SpeechBubble>
`),
  args: { avatar, children: "South-facing beds get the most sun, so put tomatoes and peppers there, and keep lettuce where the fence gives it some afternoon shade." },
};
