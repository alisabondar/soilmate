import { describe, expect, test } from "bun:test";
import type { ClimateContext, GuideEntry } from "../types";
import { refreshGuideTiming } from "./refresh";

const denver: ClimateContext = {
  hardinessZone: "5b",
  temperatureRange: null,
  frost: { lastSpringFrost: "05-04", firstFallFrost: "10-07", growingSeasonDays: 156, yearsAnalyzed: 5 },
  forecast: null,
};

const entry = (plantName: string, over: Partial<GuideEntry> = {}): GuideEntry => ({
  id: `guide-${plantName}`, plantName, quantity: 2, whenToPlant: "next_season", timingLabel: "Plant this spring",
  timingDetails: "Written for you.", spacingInches: 18, sowingAmount: "", plantingDepth: "", watering: "", notes: "", ...over,
});
const day = (value: string) => new Date(`${value}T12:00:00Z`);
const timing = (guide: GuideEntry[]) => guide.map((item) => [item.whenToPlant, item.timingLabel]);

describe("refreshGuideTiming", () => {
  test("a December plan opened in May says to plant tomatoes now", () => {
    const guide = refreshGuideTiming([entry("Tomato")], denver, day("2026-12-22"), day("2027-05-10"));
    expect(timing(guide)).toEqual([["now", "Plant now"]]);
    expect(guide[0].timingDetails).toContain("May 4");
  });

  test("a December plan opened in April says next month", () => {
    expect(timing(refreshGuideTiming([entry("Tomato")], denver, day("2026-12-22"), day("2027-04-05")))).toEqual([
      ["next_month", "Plant next month"],
    ]);
  });

  test("once this year's window has passed it names next year's season", () => {
    const guide = [entry("Tomato", { whenToPlant: "now", timingLabel: "Plant now" })];
    expect(timing(refreshGuideTiming(guide, denver, day("2027-05-10"), day("2027-08-15")))).toEqual([
      ["next_season", "Plant next spring"],
    ]);
  });

  test.each([
    ["Tomato", "2026-10-01"], ["Tomato", "2026-11-10"], ["Kale", "2026-10-01"], ["Kale", "2026-11-30"],
  ])("%s says next spring on %s", (plant, today) => {
    const guide = [entry(plant, { whenToPlant: "now", timingLabel: "Plant now" })];
    expect(timing(refreshGuideTiming(guide, denver, day("2026-05-10"), day(today)))[0][1]).toBe("Plant next spring");
  });

  test.each(["2026-12-05", "2027-01-20"])("on %s, this spring means the coming one", (today) => {
    const guide = [entry("Tomato", { whenToPlant: "now", timingLabel: "Plant now" })];
    expect(timing(refreshGuideTiming(guide, denver, day("2026-05-10"), day(today)))[0][1]).toBe("Plant this spring");
  });

  test("a passed window is renamed even when the plan already said later", () => {
    expect(timing(refreshGuideTiming([entry("Tomato")], denver, day("2026-12-22"), day("2027-08-15")))).toEqual([
      ["next_season", "Plant next spring"],
    ]);
  });

  test("on the day it is made, a plan keeps its own wording", () => {
    const own = [entry("Tomato", { whenToPlant: "now", timingLabel: "Start seeds indoors" })];
    expect(refreshGuideTiming(own, denver, day("2026-12-22"), day("2026-12-22"))).toEqual(own);
  });

  test("works without frost dates, using a typical season", () => {
    const planned = day("2026-12-22");
    expect(timing(refreshGuideTiming([entry("Tomato")], null, planned, day("2027-05-20")))[0][0]).toBe("now");
    expect(timing(refreshGuideTiming([entry("Tomato")], null, planned, day("2027-08-15")))[0][1]).toBe("Plant next spring");
    expect(refreshGuideTiming([entry("Tomato")], null, planned, day("2027-05-20"))[0].timingDetails).not.toMatch(/April|15/);
  });

  test("plants without facts keep what the plan said", () => {
    const unknown = [entry("Moonflower Zebra")];
    expect(refreshGuideTiming(unknown, denver, day("2026-12-22"), day("2027-07-15"))).toEqual(unknown);
  });

  test("everything but the timing is untouched", () => {
    const [fresh] = refreshGuideTiming([entry("Tomato", { notes: "Stake it." })], denver, day("2026-12-22"), day("2027-05-10"));
    expect(fresh).toMatchObject({ plantName: "Tomato", quantity: 2, spacingInches: 18, notes: "Stake it." });
  });
});
