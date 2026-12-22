"use client";

import { Check } from "lucide-react";
import { Checkbox as RadixCheckbox } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cx } from "../cx";
import { useField } from "../field/Field";
import styles from "./Checkbox.module.css";

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: ReactNode;
  /** Shown after the label, such as a count or a help button. */
  children?: ReactNode;
  id?: string;
  /** Goes on the whole row. */
  className?: string;
}

export function Checkbox({ checked, onCheckedChange, label, children, id, className }: CheckboxProps) {
  const field = useField();
  const ownId = useId();
  const boxId = id ?? field.id ?? ownId;
  return (
    <div className={cx(styles.row, className)}>
      <RadixCheckbox.Root
        {...field}
        id={boxId}
        className={styles.box}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
      >
        <RadixCheckbox.Indicator className={styles.check}>
          <Check size={17} strokeWidth={3} aria-hidden="true" />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label htmlFor={boxId} className={styles.label}>{label}</label>
      {children}
    </div>
  );
}
