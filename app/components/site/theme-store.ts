"use client";

import { useSyncExternalStore } from "react";
import { DARK_DEVICE, parseThemeChoice, THEME_KEY, themeFor, type ThemeChoice } from "../../../lib/theme";

const THEME_EVENT = "soilmate:theme";
/** The choice when this browser won't save it: it lasts until the page is loaded again. */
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
  // Another tab saved a choice (or cleared everything), which is newer than one this tab couldn't save.
  const onStorage = ({ key }: StorageEvent) => {
    if (key === THEME_KEY || key === null) unsaved = null;
    update();
  };
  const device = window.matchMedia(DARK_DEVICE);
  window.addEventListener(THEME_EVENT, update);
  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", update);
  device.addEventListener("change", update);
  // The choice may have changed since the script in the page's head read it.
  applyTheme();
  return () => {
    window.removeEventListener(THEME_EVENT, update);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", update);
    device.removeEventListener("change", update);
  };
}

/** Null until React has started: the page is sent before anyone knows what this browser saved. */
export function useThemeChoice(): ThemeChoice | null {
  return useSyncExternalStore(subscribe, readChoice, () => null);
}
