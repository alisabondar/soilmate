import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cx } from "../cx";
import styles from "./Button.module.css";

/** Only the looks that were designed. A gold ghost button, say, doesn't compile. */
type ButtonLook =
  | { variant?: "primary"; tone?: "default" | "gold" }
  | { variant: "secondary" | "ghost"; tone?: "default" }
  | { variant: "quiet" | "text"; tone?: "default" | "danger" };

export type ButtonProps = ComponentProps<"button"> &
  ButtonLook & {
    size?: "sm" | "md" | "lg";
  } & (
    | { asChild?: false }
    | {
        /** Gives the look to the one child instead, such as a link. */
        asChild: true;
        /** Links can't be disabled: they'd still work. */
        disabled?: never;
      }
  );

export function Button({
  variant = "primary",
  tone = "default",
  size = "md",
  asChild = false,
  type = "button",
  className,
  ...props
}: ButtonProps) {
  const look = cx(styles.button, styles[variant], styles[size], tone !== "default" && styles[tone], className);
  return asChild ? <Slot.Root className={look} {...props} /> : <button type={type} className={look} {...props} />;
}
