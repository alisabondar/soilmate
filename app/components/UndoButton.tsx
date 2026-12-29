"use client";

import { Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@soilmate/ui";

/** What pressing Undo takes back, e.g. "Undo shuffle". */
export interface UndoAction {
  label: string;
  run: () => void;
}

interface UndoButtonProps {
  /** Nothing to undo: no button. */
  undo: UndoAction | undefined;
  /** Looks like a link, to sit beside text. */
  inline?: boolean;
  className?: string;
  /** Pressing the last Undo removes the button, so this moves the focus somewhere near it. */
  onGone: () => void;
}

const INLINE = { variant: "text" } as const;
const BOXED = { variant: "secondary" } as const;

export default function UndoButton({ undo, inline = false, className, onGone }: UndoButtonProps) {
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current && !undo) onGone();
    pressed.current = false;
  }, [undo, onGone]);

  if (!undo) return null;
  return (
    <Button
      {...(inline ? INLINE : BOXED)}
      className={className}
      onClick={() => {
        pressed.current = true;
        undo.run();
      }}
    >
      {inline ? null : <Undo2 size={16} aria-hidden="true" />}
      {undo.label}
    </Button>
  );
}
