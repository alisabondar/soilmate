"use client";

import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { useField } from "../field/Field";
import styles from "./SegmentedControl.module.css";

export interface SegmentedControlProps<T extends string> {
  /** What's being chosen, for screen readers. */
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  /** An option's title explains it on hover. Keep it an extra: touch screens never show it. */
  options: readonly { value: T; label: string; icon?: ReactNode; title?: string }[];
}

/** A choice between two or three short options, all in view. For more, use Select. */
export function SegmentedControl<T extends string>({ label, value, onValueChange, options }: SegmentedControlProps<T>) {
  return (
    <RadioGroup.Root
      {...useField()}
      className={styles.group}
      aria-label={label}
      orientation="horizontal"
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
    >
      {options.map((option) => (
        <RadioGroup.Item key={option.value} value={option.value} className={styles.option} title={option.title}>
          {option.icon}
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
