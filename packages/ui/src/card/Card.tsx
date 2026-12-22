import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cx } from "../cx";
import styles from "./Card.module.css";

export interface CardProps extends ComponentProps<"div"> {
  /** `sheet` is a whole album page, `box` a panel on it, `item` one thing in a list. */
  variant?: "sheet" | "box" | "item";
  /** Gives the look to the one child instead, such as a link. */
  asChild?: boolean;
}

export function Card({ variant = "box", asChild = false, className, ...props }: CardProps) {
  const look = cx(styles.card, styles[variant], className);
  return asChild ? <Slot.Root className={look} {...props} /> : <div className={look} {...props} />;
}
