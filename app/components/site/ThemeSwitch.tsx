"use client";

import { SegmentedControl } from "@soilmate/ui";
import { Monitor, Moon, Sun } from "lucide-react";
import type { ThemeChoice } from "../../../lib/theme";
import { chooseTheme, useThemeChoice } from "./theme-store";
import "./site.css";

const OPTIONS = [
  { value: "day", label: "Day", icon: <Sun size={16} aria-hidden="true" /> },
  { value: "night", label: "Night", icon: <Moon size={16} aria-hidden="true" /> },
  { value: "device", label: "Match my device", icon: <Monitor size={16} aria-hidden="true" /> },
] as const;

/** Day, Night garden, or whichever the device uses. */
export default function ThemeSwitch() {
  const choice = useThemeChoice();
  return (
    // Until React knows the choice, the stylesheet fills in the one that the script in the page's head found.
    <span className="theme-switch" data-loading={choice === null || undefined}>
      <SegmentedControl<ThemeChoice | ""> iconOnly label="Theme" value={choice ?? ""} onValueChange={(next) => next && chooseTheme(next)} options={OPTIONS} />
    </span>
  );
}
