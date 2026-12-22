import type { ReactNode } from "react";
import { cx } from "../cx";
import styles from "./Toast.module.css";

/**
 * Where toasts appear. Keep it on the page while it's empty: screen readers only announce what's
 * added to a region they already know. The app decides which toasts to show, and for how long.
 */
export function ToastList({ children }: { children: ReactNode }) {
  return <div role="status" aria-atomic="false" className={styles.list}>{children}</div>;
}

export interface ToastProps {
  tone?: "default" | "highlight" | "success" | "notice";
  children: ReactNode;
}

export function Toast({ tone = "default", children }: ToastProps) {
  return <p className={cx(styles.toast, tone !== "default" && styles[tone])}>{children}</p>;
}
