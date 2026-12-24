"use client";

import { Tabs as RadixTabs } from "radix-ui";
import type { ReactNode } from "react";
import { cx } from "../cx";
import styles from "./Tabs.module.css";

export type TabsRootProps = {
  children: ReactNode;
  className?: string;
} & (
  | { /** The open tab, when the app keeps track of it. */ value: string; onValueChange: (value: string) => void; defaultValue?: never }
  | { /** The tab that starts open. */ defaultValue: string; onValueChange?: (value: string) => void; value?: never }
);

export function TabsRoot(props: TabsRootProps) {
  return <RadixTabs.Root {...props} />;
}

export interface TabsListProps {
  /** What the tabs are for, for screen readers. */
  label: string;
  /** A control at the right end of the row. */
  end?: ReactNode;
  /** What happens when they don't all fit: long names wrap inside their tabs, or the row scrolls. Scrolling hides some, so keep it for tabs that are all alike. */
  overflow?: "wrap" | "scroll";
  children: ReactNode;
}

export function TabsList({ label, end, overflow = "wrap", children }: TabsListProps) {
  return (
    <div className={styles.row}>
      <RadixTabs.List className={cx(styles.list, styles[overflow])} aria-label={label}>{children}</RadixTabs.List>
      {end ? <div className={styles.end}>{end}</div> : null}
    </div>
  );
}

export interface TabsItemProps {
  /** Pairs a tab with its panel. It becomes part of their ids, so it can't have spaces. */
  value: string;
  children: ReactNode;
}

export function TabsTab({ value, children }: TabsItemProps) {
  return <RadixTabs.Trigger value={value} className={styles.tab}>{children}</RadixTabs.Trigger>;
}

/** Every panel stays on the page, hidden by CSS on screen only, so that all of them print. */
export function TabsPanel({ value, children }: TabsItemProps) {
  return <RadixTabs.Content value={value} forceMount className={styles.panel}>{children}</RadixTabs.Content>;
}

export interface TabsStaticProps {
  title: ReactNode;
  /** A control at the right end of the row. */
  end?: ReactNode;
  children: ReactNode;
}

/** A panel with a title shaped like an open tab, for when there's only one thing and nothing to switch to. */
export function TabsStatic({ title, end, children }: TabsStaticProps) {
  return (
    <div>
      <div className={styles.row}>
        <div className={cx(styles.list, styles.wrap)}>
          <div className={cx(styles.tab, styles.title)}><span>{title}</span></div>
        </div>
        {end ? <div className={styles.end}>{end}</div> : null}
      </div>
      <div className={styles.panel}>{children}</div>
    </div>
  );
}
