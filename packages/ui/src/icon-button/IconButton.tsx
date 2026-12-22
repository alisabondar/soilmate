import type { ComponentProps, ReactNode } from "react";
import { cx } from "../cx";
import styles from "./IconButton.module.css";

export type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children"> & {
  /** Says what the button does, for screen readers. */
  label: string;
  /** The icon. Hide it from screen readers with aria-hidden. */
  children: ReactNode;
};

export function IconButton({ label, type = "button", className, ...props }: IconButtonProps) {
  return <button type={type} aria-label={label} className={cx(styles.button, className)} {...props} />;
}
