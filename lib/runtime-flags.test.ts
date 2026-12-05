import { describe, expect, test } from "bun:test";
import { aiEnabled, chatEnabled, climateEnabled } from "./runtime-flags";

const env = (vars: Record<string, string> = {}): NodeJS.ProcessEnv => ({ NODE_ENV: "test", ...vars });

describe("runtime flags", () => {
  test("everything is on by default", () => {
    expect(aiEnabled(env())).toBe(true);
    expect(climateEnabled(env())).toBe(true);
    expect(chatEnabled(env())).toBe(true);
  });

  test("SOILMATE_* set to off switches each one off", () => {
    expect(aiEnabled(env({ SOILMATE_AI: "off" }))).toBe(false);
    expect(climateEnabled(env({ SOILMATE_CLIMATE: "off" }))).toBe(false);
    expect(chatEnabled(env({ SOILMATE_CHAT: "off" }))).toBe(false);
    expect(aiEnabled(env({ SOILMATE_AI: "on" }))).toBe(true);
  });
});
