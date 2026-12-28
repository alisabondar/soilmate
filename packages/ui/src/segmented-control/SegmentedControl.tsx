"use client";

import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cx } from "../cx";
import { useField } from "../field/Field";
import styles from "./SegmentedControl.module.css";

export interface SegmentedControlProps<T extends string> {
  /** What's being chosen, for screen readers. */
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  /** An option's title explains it on hover. Keep it an extra: touch screens never show it. */
  options: readonly { value: T; label: string; icon?: ReactNode; title?: string }[];
  /** Shows only the icons, so every option needs one. Labels are still read out, and show on hover. */
  iconOnly?: boolean;
}

/** A choice between two or three short options, all in view. For more, use Select. */
export function SegmentedControl<T extends string>({ label, value, onValueChange, options, iconOnly = false }: SegmentedControlProps<T>) {
  return (
    <RadioGroup.Root
      {...useField()}
      className={cx(styles.group, iconOnly && styles.iconOnly)}
      aria-label={label}
      orientation="horizontal"
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={styles.option}
          aria-label={iconOnly ? option.label : undefined}
          title={option.title ?? (iconOnly ? option.label : undefined)}
        >
          {option.icon}
          {iconOnly ? null : option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
