"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select as RadixSelect } from "radix-ui";
import { useField } from "../field/Field";
import styles from "./Select.module.css";

export interface SelectOption {
  value: string;
  label: string;
  /** A second line, shown only in the open list. */
  description?: string;
}

export interface SelectProps {
  /** The chosen option's value, or "" for none yet. */
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  id?: string;
  /** Names it when there's no Field around it. */
  "aria-label"?: string;
  disabled?: boolean;
}

export function Select({ value, onValueChange, options, placeholder = "Select one", id, disabled, "aria-label": label }: SelectProps) {
  const field = useField();
  return (
    <RadixSelect.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <RadixSelect.Trigger {...field} id={id ?? field.id} aria-label={label} className={styles.box}>
        <span className={styles.value}><RadixSelect.Value placeholder={placeholder} /></span>
        <RadixSelect.Icon className={styles.icon}><ChevronDown size={17} aria-hidden="true" /></RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content className={styles.list} position="popper" sideOffset={6} collisionPadding={8}>
          <RadixSelect.Viewport className={styles.options}>
            {options.map((option) => (
              // Radix names an option by its label alone; without that, its description is read out too.
              <RadixSelect.Item key={option.value} value={option.value} className={styles.option} aria-labelledby={undefined}>
                <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                {option.description ? <span className={styles.description}>{option.description}</span> : null}
                <RadixSelect.ItemIndicator className={styles.check}><Check size={15} aria-hidden="true" /></RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
