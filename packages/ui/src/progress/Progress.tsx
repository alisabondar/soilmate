import { cx } from "../cx";
import styles from "./Progress.module.css";

export interface ProgressProps {
  /** What's progressing, for screen readers. */
  label: string;
  /** 0 to 100. Anything outside that is brought into range. */
  value: number;
  size?: "sm" | "md";
}

/** A bar as wide as its container. Say the number in text beside it. */
export function Progress({ label, value, size = "md" }: ProgressProps) {
  const percent = Math.round(Math.min(100, Math.max(0, value || 0)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cx(styles.track, styles[size])}
    >
      <div className={styles.bar} style={{ width: `${percent}%` }} />
    </div>
  );
}
