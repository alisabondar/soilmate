"use client";

import { CircleAlert } from "lucide-react";
import { createContext, useContext, useId, type ReactNode } from "react";
import styles from "./Field.module.css";

interface FieldControlProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
}

const FieldContext = createContext<FieldControlProps>({});

/** For controls inside a Field: ties them to its label, hint and error. Returns {} outside one. */
export const useField = () => useContext(FieldContext);

export interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  /** What to fix. Marks the control as invalid while it's set. */
  error?: ReactNode;
  required?: boolean;
  /** The control's id. Set it here, not on the control, so the label follows. */
  id?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, required, id, children }: FieldProps) {
  const ownId = useId();
  const controlId = id ?? ownId;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={controlId}>
        {label}{required ? " *" : null}
      </label>
      <FieldContext
        value={{
          id: controlId,
          "aria-describedby": [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined,
          "aria-invalid": error ? true : undefined,
          "aria-required": required ? true : undefined,
        }}
      >
        {children}
      </FieldContext>
      {hint ? <p id={hintId} className={styles.hint}>{hint}</p> : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
