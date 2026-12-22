import type { ReactNode } from "react";
import styles from "./SpeechBubble.module.css";

export interface SpeechBubbleProps {
  /** Who's talking. The bubble's tail points at it. */
  avatar: ReactNode;
  /** Reads new words out to screen readers, for a bubble that changes as someone goes. */
  live?: boolean;
  children: ReactNode;
}

export function SpeechBubble({ avatar, live = false, children }: SpeechBubbleProps) {
  return (
    <div className={styles.row}>
      <div className={styles.avatar}>{avatar}</div>
      <p className={styles.bubble} aria-live={live ? "polite" : undefined}>{children}</p>
    </div>
  );
}
