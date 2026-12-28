import { describe, expect, test } from "bun:test";
import { guideEntryFromFacts } from "./garden-plan";
import { thisMonth } from "./this-month";
import type { StoredPlannerResult } from "./types";

const climate = {
  hardinessZone: "6a",
  temperatureRange: null,
  frost: { lastSpringFrost: "04-25", firstFallFrost: "10-10", growingSeasonDays: 168, yearsAnalyzed: 10 },
  forecast: null,
};
type Crop = string | { name: string; quantity?: number; followUp?: string };

/** A garden made on `made`, last changed on `changed`. */
function garden(made: string, crops: Crop[], extra: Partial<StoredPlannerResult> = {}) {
  const day = new Date(`${made}T12:00:00Z`);
  const plants = crops.map((crop, index) => {
    const { name, quantity = 4, followUp } = typeof crop === "string" ? { name: crop } as Exclude<Crop, string> : crop;
    return { id: `p${index}`, name, quantity, spacingInches: 12, ...(followUp ? { followUp: { name: followUp, quantity: 4, spacingInches: 6 } } : {}) };
  });
  return {
    generatedAt: day.toISOString(),
    climate,
    plan: { layout: { beds: [], plants }, plantingGuide: plants.map((plant) => guideEntryFromFacts(plant.name, plant.quantity, climate as never, day)) },
    ...extra,
  } as unknown as StoredPlannerResult;
}
const on = (day: string) => new Date(`${day}T12:00:00Z`);

describe("thisMonth", () => {
  test("follows a garden planned over the winter through its season", () => {
    const album = garden("2026-01-10", ["Tomato", "Spinach"]);
    expect(thisMonth(album, on("2026-03-02")).plant).toEqual(["Spinach"]);
    const may = thisMonth(album, on("2026-05-10"));
    expect(may.plant).toEqual(["Tomato"]);
    expect(may.pick).toEqual(["Spinach"]);
    const september = thisMonth(album, on("2026-09-10"));
    expect(september.plant).toEqual([]); // Spinach is finished, not due again.
    expect(september.pick).toEqual(["Tomato"]);
  });

  test("a garden planned in June is planted then, with nothing to pick yet", () => {
    const album = garden("2026-06-15", ["Tomato", "Spinach"]);
    expect(thisMonth(album, on("2026-06-15"))).toMatchObject({ plant: ["Tomato", "Spinach"], pick: [] });
    // Tomato takes 70 days, so late August, not the usual July.
    expect(thisMonth(album, on("2026-07-20")).pick).toEqual(["Spinach"]);
    expect(thisMonth(album, on("2026-09-01")).pick).toContain("Tomato");
  });

  test("a garden planned too late for this year waits for the next", () => {
    const album = garden("2026-11-05", ["Tomato"]);
    expect(thisMonth(album, on("2026-12-28"))).toEqual({ month: 11, plant: [], pick: [], growing: false, plantingStarts: 4 });
    expect(thisMonth(album, on("2027-05-10")).plant).toEqual(["Tomato"]);
    expect(thisMonth(album, on("2027-08-10")).pick).toEqual(["Tomato"]);
  });

  test("a stamped plant is no longer due, and a harvested one is done", () => {
    const stamped = (stamp: string, day: string) =>
      thisMonth(garden("2026-01-10", ["Tomato"], { stamps: { tomato: stamp }, updatedAt: on(day).toISOString() } as never), on(day));
    expect(stamped("planted", "2026-05-10")).toMatchObject({ plant: [], growing: true });
    expect(stamped("growing", "2026-08-10").pick).toEqual(["Tomato"]);
    expect(stamped("harvested", "2026-08-10")).toMatchObject({ plant: [], pick: [], growing: false });
  });

  test("last year's stamps don't count this year", () => {
    const album = garden("2026-01-10", ["Tomato"], { stamps: { tomato: "harvested" }, updatedAt: "2026-09-20T12:00:00Z" });
    expect(thisMonth(album, on("2027-05-10")).plant).toEqual(["Tomato"]);
  });

  test("a follow-up crop is due once the first one is finished, whatever the first one's stamp", () => {
    const album = garden("2026-01-10", [{ name: "Radish", followUp: "Bush Bean" }], { stamps: { radish: "harvested" }, updatedAt: "2026-05-20T12:00:00Z" });
    const months = Array.from({ length: 12 }, (_, month) => thisMonth(album, new Date(Date.UTC(2026, month, 15, 12))));
    const sown = months.findIndex((month) => month.plant.includes("Bush Bean"));
    expect(sown).toBeGreaterThan(3);
    expect(months.slice(sown + 1).some((month) => month.pick.includes("Bush Bean"))).toBe(true);
    expect(months.some((month) => month.pick.includes("Radish"))).toBe(false);
  });

  test("lists a plant once, and skips ones the garden no longer has", () => {
    const album = garden("2026-01-10", ["Tomato", "Tomato", { name: "Basil", quantity: 0 }]);
    expect(thisMonth(album, on("2026-05-10")).plant).toEqual(["Tomato"]);
  });

  test("never lists a plant under both", () => {
    const album = garden("2026-04-02", ["Tomato", "Spinach", "Radish", "Kale", "Bush Bean", "Basil", "Mystery Plant"]);
    for (let month = 3; month < 24; month += 1) {
      const { plant, pick } = thisMonth(album, new Date(Date.UTC(2026, month, 15, 12)));
      expect(plant.filter((name) => pick.includes(name))).toEqual([]);
    }
  });

  test("copes with a garden that has no climate, no guide and an unknown plant", () => {
    const album = garden("2026-01-10", ["Mystery Plant"], { climate: null });
    album.plan!.plantingGuide = undefined as never;
    expect(thisMonth(album, on("2026-04-10")).plant).toEqual(["Mystery Plant"]);
  });

  test("while a follow-up crop waits its turn, planting starts with it", () => {
    const album = garden("2026-01-10", [{ name: "Radish", followUp: "Bush Bean" }], { stamps: { radish: "harvested" }, updatedAt: "2026-04-20T12:00:00Z" });
    const starts = thisMonth(album, on("2026-04-25")).plantingStarts!;
    expect(starts).toBeGreaterThan(3);
    expect(thisMonth(album, new Date(Date.UTC(2026, starts, 15, 12))).plant).toEqual(["Bush Bean"]);
  });

  test("agrees with the plan's own \"Plant now\", even late in the season", () => {
    const album = garden("2026-08-10", ["Tomato"]);
    album.plan!.plantingGuide[0].whenToPlant = "now";
    album.plan!.plantingGuide[0].timingLabel = "Plant now";
    expect(thisMonth(album, on("2026-08-12")).plant).toEqual(["Tomato"]);
  });

  test("lists an unknown plant the plan says to plant now, but not forever", () => {
    const album = garden("2026-06-15", ["Mystery Plant"]);
    album.plan!.plantingGuide[0].whenToPlant = "now";
    expect(thisMonth(album, on("2026-06-20")).plant).toEqual(["Mystery Plant"]);
    expect(thisMonth(album, on("2026-12-20")).plant).toEqual([]);
  });

  test("a stamped plant is in the ground, however late the garden was made", () => {
    const album = garden("2026-08-10", ["Tomato"], { stamps: { tomato: "planted" }, updatedAt: "2026-08-11T12:00:00Z" });
    expect(thisMonth(album, on("2026-08-20"))).toMatchObject({ plant: [], growing: true, plantingStarts: null });
    expect(thisMonth(album, on("2026-10-20")).pick).toEqual(["Tomato"]);
  });
});
