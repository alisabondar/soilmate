import type { ReactNode } from "react";
import type { RosieMood } from "../../lib/rosie";
import { Rosie } from "./Rosie";
import "./pixel.css";

type RosieSaysProps = {
  mood?: RosieMood;
  children: ReactNode;
  /** Announce changes to screen readers (for a bubble whose words change as the user goes). */
  live?: boolean;
  className?: string;
};

/** Rosie with a speech bubble: for the friendly, conversational lines in the flow. */
export function RosieSays({ mood = "hello", children, live, className }: RosieSaysProps) {
  return (
    <div className={className ? `rosie-says ${className}` : "rosie-says"}>
      <Rosie mood={mood} size={64} className="rosie-float" />
      <p className="rosie-bubble" aria-live={live ? "polite" : undefined}>
        {children}
      </p>
    </div>
  );
}
