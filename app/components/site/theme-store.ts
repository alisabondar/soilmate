"use client";

import { useSyncExternalStore } from "react";
import { DARK_DEVICE, parseThemeChoice, THEME_KEY, themeFor, type ThemeChoice } from "../../../lib/theme";

const THEME_EVENT = "soilmate:theme";
/** The choice when this browser won't save it: it lasts until the page is closed. */
let unsaved: ThemeChoice | null = null;

function readChoice(): ThemeChoice {
  if (unsaved) return unsaved;
  try {
    return parseThemeChoice(window.localStorage.getItem(THEME_KEY));
  } catch {
    return "day";
  }
}

function applyTheme() {
  document.documentElement.dataset.theme = themeFor(readChoice(), window.matchMedia(DARK_DEVICE).matches);
}

export function chooseTheme(choice: ThemeChoice) {
  try {
    window.localStorage.setItem(THEME_KEY, choice);
    unsaved = null;
  } catch {
    unsaved = choice;
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Follows this page's switch, other tabs, the device, and the back button, which can bring back an old page. */
function subscribe(onChange: () => void) {
  const update = () => {
    applyTheme();
    onChange();
  };
  const device = window.matchMedia(DARK_DEVICE);
  const events = [THEME_EVENT, "storage", "pageshow"];
  events.forEach((name) => window.addEventListener(name, update));
  device.addEventListener("change", update);
  return () => {
    events.forEach((name) => window.removeEventListener(name, update));
    device.removeEventListener("change", update);
  };
}

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(subscribe, readChoice, () => "day");
}
