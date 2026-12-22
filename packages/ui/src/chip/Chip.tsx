import type { ComponentProps } from "react";
import { cx } from "../cx";
import styles from "./Chip.module.css";

export interface ChipProps extends ComponentProps<"button"> {
  /** Makes it a toggle, on or off. Leave it out for a chip that just does something. */
  selected?: boolean;
}

/** A small suggestion to tap. For a main action, use Button. */
export function Chip({ selected, type = "button", className, ...props }: ChipProps) {
  return <button type={type} aria-pressed={selected} className={cx(styles.chip, className)} {...props} />;
}
