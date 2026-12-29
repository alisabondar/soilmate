/** Day or Night garden: which one was chosen on this device, and which one that means right now. */
export type Theme = "day" | "night";
export type ThemeChoice = Theme | "device";

/** Saved as a plain word, not JSON, so backups skip it: it belongs to this device, not to the garden. */
export const THEME_KEY = "soilmate_theme";
export const DARK_DEVICE = "(prefers-color-scheme: dark)";

export function parseThemeChoice(saved: string | null): ThemeChoice {
  return saved === "night" || saved === "device" ? saved : "day";
}

export function themeFor(choice: ThemeChoice, deviceIsDark: boolean): Theme {
  if (choice === "device") return deviceIsDark ? "night" : "day";
  return choice;
}

/** Runs in the page's <head>, before anything is drawn, so a night page never flashes light, nor its switch Day. */
export const THEME_SCRIPT = `(function(){var t="day",c=t;try{var s=localStorage.getItem("${THEME_KEY}");if(s==="night"||s==="device")c=s;if(c==="night"||c==="device"&&matchMedia("${DARK_DEVICE}").matches)t="night"}catch(e){}var d=document.documentElement.dataset;d.theme=t;d.themeChoice=c})()`;
