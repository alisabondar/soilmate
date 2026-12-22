import { describe, expect, test } from "bun:test";
import { createFallbackGardenPlan } from "./garden-plan";
import { legacyProgressKey, loadGardenProgress, newerResult, startProgress, toggleQuest, toggleStamp } from "./garden-progress";
import type { GardenPlan, StoredPlannerResult } from "./types";

const plan = createFallbackGardenPlan({
  zipCode: "80205",
  gardenType: "raised_beds",
  gardenTypeLabel: "Raised beds",
  plantTypes: ["vegetables"],
  selectedPlants: ["Vegetables"],
  preferences: "",
  units: [{ width: 8, length: 4, sunExposure: "full_sun" }],
}) as GardenPlan;

function renamed(name: string): GardenPlan {
  const [first, ...rest] = plan.layout.plants;
  return { ...plan, layout: { ...plan.layout, plants: [{ ...first, name }, ...rest] } };
}

const started = (id = "2026-12-22T10:00:00.000Z"): StoredPlannerResult => ({
  generatedAt: id, aiGeneratedAt: id, plan, ...startProgress(id),
});

describe("garden progress", () => {
  test("stamps and quests stay when a plant is swapped", () => {
    const stamped = toggleQuest(toggleStamp(started(), "Kale", "planted"), "Kale");
    const swapped = loadGardenProgress({ ...stamped, plan: renamed("Pea") }, () => null);
    expect(swapped.stamps).toEqual({ kale: "planted" });
    expect(swapped.quests).toEqual(["kale"]);
    expect(swapped.progressKey).toBe(stamped.progressKey as string);
  });

  test("a stamp replaces the last one, and pressing it again clears it", () => {
    const planted = toggleStamp(started(), "Kale", "planted");
    const growing = toggleStamp(planted, "kale", "growing");
    expect(growing.stamps).toEqual({ kale: "growing" });
    expect(toggleStamp(growing, "Kale", "growing").stamps).toEqual({});
    expect(planted.stamps).toEqual({ kale: "planted" });
  });

  test("a quest ticks on and off", () => {
    const done = toggleQuest(started(), "Kale");
    expect(done.quests).toEqual(["kale"]);
    expect(toggleQuest(done, "Kale").quests).toEqual([]);
  });

  test("a garden saved before this change picks up its old stamps, quests and XP key", () => {
    const key = legacyProgressKey(plan);
    const stored: Record<string, unknown> = { [key]: { tomato: "harvested", kale: "eaten" }, [`${key}_quests`]: ["tomato", 4] };
    const loaded = loadGardenProgress({ generatedAt: "old", plan }, (name) => stored[name] ?? null);
    expect(loaded.stamps).toEqual({ tomato: "harvested" });
    expect(loaded.quests).toEqual(["tomato"]);
    expect(loaded.progressKey).toBe(key);
  });

  test("a new garden never picks up an old garden's stamps, even with the same plants", () => {
    const loaded = loadGardenProgress(started(), () => ({ tomato: "harvested" }));
    expect(loaded.stamps).toEqual({});
  });
});

describe("newerResult", () => {
  const at = (updatedAt: string | undefined, id = "a"): StoredPlannerResult => ({ generatedAt: id, plan, updatedAt });

  test("a tab restored with an old copy uses the saved garden", () => {
    const saved = at("2026-12-22T12:00:00.000Z");
    expect(newerResult(at("2026-12-22T10:00:00.000Z"), saved)).toBe(saved);
    expect(newerResult(at(undefined), saved)).toBe(saved);
  });

  test("the tab's copy wins when it is newer, undated, or a different garden", () => {
    const tab = at("2026-12-22T12:00:00.000Z");
    expect(newerResult(tab, at("2026-12-22T10:00:00.000Z"))).toBe(tab);
    expect(newerResult(tab, undefined)).toBe(tab);
    expect(newerResult(tab, at("2027-01-01T00:00:00.000Z", "b"))).toBe(tab);
    const undated = at(undefined);
    expect(newerResult(undated, at(undefined))).toBe(undated);
  });
});
