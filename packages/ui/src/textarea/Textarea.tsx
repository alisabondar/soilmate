"use client";

import type { ComponentProps } from "react";
import { cx } from "../cx";
import { useField } from "../field/Field";
import styles from "../input/Input.module.css";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...useField()} className={cx(styles.control, styles.multiLine, className)} {...props} />;
}
