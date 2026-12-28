"use client";

import { SegmentedControl } from "@soilmate/ui";
import { Monitor, Moon, Sun } from "lucide-react";
import { chooseTheme, useThemeChoice } from "./theme-store";

const OPTIONS = [
  { value: "day", label: "Day", icon: <Sun size={16} aria-hidden="true" /> },
  { value: "night", label: "Night", icon: <Moon size={16} aria-hidden="true" /> },
  { value: "device", label: "Match my device", icon: <Monitor size={16} aria-hidden="true" /> },
] as const;

/** Day, Night garden, or whichever the device uses. */
export default function ThemeSwitch() {
  return <SegmentedControl iconOnly label="Theme" value={useThemeChoice()} onValueChange={chooseTheme} options={OPTIONS} />;
}
