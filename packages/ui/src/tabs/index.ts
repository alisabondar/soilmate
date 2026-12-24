import { TabsList, TabsPanel, TabsRoot, TabsStatic, TabsTab } from "./Tabs";

/** Grouped here, not in Tabs.tsx: a server page can't read Tabs.Root off a "use client" file. */
export const Tabs = { Root: TabsRoot, List: TabsList, Tab: TabsTab, Panel: TabsPanel, Static: TabsStatic };
