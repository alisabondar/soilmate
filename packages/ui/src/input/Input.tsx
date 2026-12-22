"use client";

import type { ComponentProps } from "react";
import { cx } from "../cx";
import { useField } from "../field/Field";
import styles from "./Input.module.css";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...useField()} className={cx(styles.control, className)} {...props} />;
}
