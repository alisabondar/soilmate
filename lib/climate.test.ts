import { beforeEach, describe, expect, test } from "bun:test";
import {
  clearClimateCache,
  computeFrostDates,
  currentClimate,
  frostTonight,
  getClimateContext,
  summarizeForecast,
  type FetchImpl,
} from "./climate";

function yearOfMins(year: number, frostDays: Set<string>) {
  const dates: string[] = [];
  const mins: number[] = [];
  for (let day = 0; day < 365; day += 1) {
    const date = new Date(Date.UTC(year, 0, 1) + day * 86400000).toISOString().slice(0, 10);
    dates.push(date);
    mins.push(frostDays.has(date.slice(5)) ? -2 : 8);
  }
  return { dates, mins };
}

function jsonResponse(body: unknown, ok = true): ReturnType<FetchImpl> {
  return Promise.resolve({ ok, status: ok ? 200 : 503, json: () => Promise.resolve(body) });
}

describe("computeFrostDates", () => {
  test("takes the median last spring and first fall frost across years", () => {
    const years = [
      yearOfMins(2021, new Set(["04-20", "10-10"])),
      yearOfMins(2022, new Set(["04-25", "10-15"])),
      yearOfMins(2023, new Set(["04-30", "10-20"])),
    ];
    const result = computeFrostDates(
      years.flatMap((y) => y.dates),
      years.flatMap((y) => y.mins),
    );
    expect(result.lastSpringFrost).toBe("04-25");
    expect(result.firstFallFrost).toBe("10-15");
    expect(result.growingSeasonDays).toBe(173);
    expect(result.yearsAnalyzed).toBe(3);
  });

  test("treats 0 °C as frost and reports a year-round season without frost", () => {
    const frost = computeFrostDates(["2023-03-01", "2023-11-01"], [0, 0.1]);
    expect(frost.lastSpringFrost).toBe("03-01");
    expect(frost.firstFallFrost).toBeNull();

    const frostFree = computeFrostDates(["2023-01-01"], [12]);
    expect(frostFree.growingSeasonDays).toBe(365);
  });
});

describe("summarizeForecast", () => {
  test("flags forecast frost days", () => {
    const result = summarizeForecast({
      time: ["2026-10-20", "2026-10-21"],
      temperature_2m_min: [3, -1],
      temperature_2m_max: [14, 9],
    });
    expect(result.frostWarning).toBe(true);
    expect(result.frostDays).toEqual(["2026-10-21"]);
  });
});

describe("getClimateContext", () => {
  beforeEach(() => clearClimateCache());

  const zone = { zone: "6a", temperature_range: "-10 to -5", coordinates: { lat: "39.7", lon: "-104.9" } };

  test("keeps the zone when Open-Meteo sources fail", async () => {
    const fetchImpl: FetchImpl = (url) =>
      url.includes("phzmapi") ? jsonResponse(zone) : jsonResponse({}, false);
    const result = await getClimateContext("80205", { fetchImpl });
    expect(result).toEqual({
      hardinessZone: "6a",
      temperatureRange: "-10 to -5",
      frost: null,
      forecast: null,
    });
  });

  test("returns null when the zone lookup fails", async () => {
    const fetchImpl: FetchImpl = () => Promise.reject(new Error("network down"));
    expect(await getClimateContext("80205", { fetchImpl })).toBeNull();
  });

  test("caches lookups per ZIP", async () => {
    let calls = 0;
    const fetchImpl: FetchImpl = (url) => {
      calls += 1;
      if (url.includes("phzmapi")) return jsonResponse(zone);
      if (url.includes("archive")) {
        return jsonResponse({ daily: { time: ["2025-04-01"], temperature_2m_min: [-1] } });
      }
      return jsonResponse({ daily: { time: ["2026-10-20"], temperature_2m_min: [5], temperature_2m_max: [15] } });
    };
    const first = await getClimateContext("80205", { fetchImpl });
    const second = await getClimateContext("80205", { fetchImpl });
    expect(second).toBe(first);
    expect(calls).toBe(3);
  });
});

describe("frostTonight", () => {
  const forecast = (frostDays: string[]) => ({ days: [], frostDays, frostWarning: frostDays.length > 0 });
  // Noon local time on Dec 5, 2026.
  const today = new Date(2026, 11, 5, 12);

  test("is true when frost is forecast for today or tomorrow", () => {
    expect(frostTonight(forecast(["2026-12-05"]), today)).toBe(true);
    expect(frostTonight(forecast(["2026-12-06"]), today)).toBe(true);
  });

  test("is false for frost later in the week, an old forecast, or none", () => {
    expect(frostTonight(forecast(["2026-12-08", "2026-12-11"]), today)).toBe(false);
    // A plan saved in October and reopened now.
    expect(frostTonight(forecast(["2026-10-20"]), today)).toBe(false);
    expect(frostTonight(forecast([]), today)).toBe(false);
    expect(frostTonight(null, today)).toBe(false);
    expect(frostTonight(undefined, today)).toBe(false);
  });

  test("tomorrow rolls over month and year ends", () => {
    expect(frostTonight(forecast(["2027-01-01"]), new Date(2026, 11, 31, 22))).toBe(true);
  });
});

describe("currentClimate", () => {
  const today = new Date(2026, 11, 5, 12);
  const forecast = (first: string, frostDays: string[]) => ({
    days: [{ date: first, minC: -2, maxC: 9 }], frostDays, frostWarning: frostDays.length > 0,
  });
  const stored = {
    hardinessZone: "5b", temperatureRange: null, forecast: forecast("2026-10-20", ["2026-10-20"]),
    frost: { lastSpringFrost: "05-04", firstFallFrost: "10-07", growingSeasonDays: 156, yearsAnalyzed: 5 },
  };

  test("drops a forecast that has run out, and keeps the frost dates", () => {
    expect(currentClimate(stored, null, today)).toEqual({ ...stored, forecast: null });
  });

  test("keeps a saved forecast that still covers today", () => {
    const recent = { ...stored, forecast: forecast("2026-12-05", []) };
    expect(currentClimate(recent, null, today)).toEqual(recent);
  });

  test("uses the fresh forecast, but the plan's own frost dates", () => {
    const fresh = { ...stored, frost: null, forecast: forecast("2026-12-05", ["2026-12-06"]) };
    expect(currentClimate(stored, fresh, today)).toEqual({ ...stored, forecast: fresh.forecast });
  });

  test("a plan made while climate data was down picks it up later", () => {
    const fresh = { ...stored, forecast: forecast("2026-12-05", []) };
    expect(currentClimate(null, fresh, today)).toEqual(fresh);
    expect(currentClimate({ ...stored, frost: null }, fresh, today)?.frost).toEqual(stored.frost);
    expect(currentClimate(null, null, today)).toBeNull();
  });
});
