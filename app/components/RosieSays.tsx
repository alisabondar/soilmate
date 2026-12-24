import type { ReactNode } from "react";
import { SpeechBubble } from "@soilmate/ui";
import type { RosieMood } from "../../lib/rosie";
import { Rosie } from "./Rosie";

type RosieSaysProps = {
  mood?: RosieMood;
  children: ReactNode;
  /** Announce changes to screen readers (for a bubble whose words change as the user goes). */
  live?: boolean;
};

/** Rosie with a speech bubble: for the friendly, conversational lines in the flow. */
export function RosieSays({ mood = "hello", children, live }: RosieSaysProps) {
  return (
    <div className="rosie-says">
      <SpeechBubble avatar={<Rosie mood={mood} size={64} className="rosie-float" />} live={live}>{children}</SpeechBubble>
    </div>
  );
}
