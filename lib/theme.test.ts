import { expect, test } from "bun:test";
import { createBackup } from "./backup";
import { parseThemeChoice, THEME_KEY, THEME_SCRIPT, themeFor } from "./theme";

test.each([
  ["day", false, "day"], ["day", true, "day"],
  ["night", false, "night"], ["night", true, "night"],
  ["device", false, "day"], ["device", true, "night"],
] as const)("%s on a device that's dark (%p) is %s", (choice, deviceIsDark, theme) => {
  expect(themeFor(choice, deviceIsDark)).toBe(theme);
});

test("anything but a real choice is Day", () => {
  expect(["day", "night", "device"].map(parseThemeChoice)).toEqual(["day", "night", "device"]);
  expect([null, "", "nonsense", '"night"'].map(parseThemeChoice)).toEqual(["day", "day", "day", "day"]);
});

/** Runs the script from the page's <head> in a pretend browser, and gives what it set on the page. */
function runScript(getItem: (key: string) => string | null, dark: boolean) {
  const dataset: { theme?: string; themeChoice?: string } = {};
  new Function("localStorage", "matchMedia", "document", THEME_SCRIPT)(
    { getItem },
    (query: string) => ({ matches: query === "(prefers-color-scheme: dark)" && dark }),
    { documentElement: { dataset } },
  );
  return dataset;
}

test("the script in the page's head agrees with the app", () => {
  for (const saved of [null, "day", "night", "device", "nonsense"]) {
    for (const dark of [false, true]) {
      const page = runScript((key) => (key === THEME_KEY ? saved : null), dark);
      const themeChoice = parseThemeChoice(saved);
      expect(page, `${saved}, ${dark}`).toEqual({ theme: themeFor(themeChoice, dark), themeChoice });
    }
  }
});

test("the script leaves the page in Day when storage is blocked", () => {
  expect(runScript(() => { throw new Error("blocked"); }, true)).toEqual({ theme: "day", themeChoice: "day" });
});

test("a backup leaves the theme out: it belongs to the device, not the garden", () => {
  expect(createBackup({ [THEME_KEY]: "night", soilmate_progress: "{}" }).data).toEqual({ soilmate_progress: {} });
});
