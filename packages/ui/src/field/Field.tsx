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

interface FieldText {
  label: ReactNode;
  hint?: ReactNode;
  /** What to fix. */
  error?: ReactNode;
  required?: boolean;
}

const describedBy = (id: string, { hint, error }: FieldText) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

function Messages({ id, hint, error }: { id: string; hint?: ReactNode; error?: ReactNode }) {
  return (
    <>
      {hint ? <p id={`${id}-hint`} className={styles.hint}>{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className={styles.error}>
          <CircleAlert size={16} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </>
  );
}

export interface FieldProps extends FieldText {
  /** The control's id. Set it here, not on the control, so the label follows. */
  id?: string;
  /** One control. For several that answer one question, use FieldGroup. */
  children: ReactNode;
}

export function Field({ id, children, ...text }: FieldProps) {
  const ownId = useId();
  const controlId = id ?? ownId;
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={controlId}>
        {text.label}{text.required ? " *" : null}
      </label>
      <FieldContext
        value={{
          id: controlId,
          "aria-describedby": describedBy(controlId, text),
          "aria-invalid": text.error ? true : undefined,
          "aria-required": text.required ? true : undefined,
        }}
      >
        {children}
      </FieldContext>
      <Messages id={controlId} hint={text.hint} error={text.error} />
    </div>
  );
}

export interface FieldGroupProps extends FieldText {
  children: ReactNode;
}

/** Several controls that answer one question, such as a list of checkboxes. Each keeps its own label. */
export function FieldGroup({ children, ...text }: FieldGroupProps) {
  const id = useId();
  return (
    <fieldset className={styles.group} aria-describedby={describedBy(id, text)}>
      <legend className={styles.legend}>{text.label}{text.required ? " *" : null}</legend>
      <div className={styles.field}>
        <FieldContext value={{}}>{children}</FieldContext>
        <Messages id={id} hint={text.hint} error={text.error} />
      </div>
    </fieldset>
  );
}
