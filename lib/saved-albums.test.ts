import { describe, expect, test } from "bun:test";
import { createFallbackGardenPlan } from "./garden-plan";
import { albumTitle, hasAlbum, parseAlbums, removeAlbum, restoreAlbum, upsertAlbum } from "./saved-albums";
import type { StoredPlannerResult } from "./types";

const plannerInput = {
  zipCode: "80205",
  gardenType: "raised_beds",
  gardenTypeLabel: "Raised beds",
  plantTypes: ["vegetables"],
  selectedPlants: ["Vegetables"],
  preferences: "",
  units: [{ width: 8, length: 4, sunExposure: "full_sun" }],
};

function result(generatedAt: string): StoredPlannerResult {
  return {
    generatedAt,
    plannerInput: { ...plannerInput, inGround: null, units: [{ id: "bed-1", name: "Bed 1", width: 8, length: 4, sunExposure: "full_sun", sunExposureLabel: "full_sun" }] } as StoredPlannerResult["plannerInput"],
    plan: createFallbackGardenPlan(plannerInput),
  };
}

describe("saved albums", () => {
  test("titles summarize the inputs and plant count", () => {
    expect(albumTitle(result("a"))).toMatch(/^80205 · 1 raised bed · \d+ plants?$/);
  });

  test("saving the same plan updates it in place at the front, and no plan pushes another out", () => {
    let albums = upsertAlbum([], result("a"));
    albums = upsertAlbum(albums, result("b"));
    albums = upsertAlbum(albums, result("a"));
    expect(albums.map((album) => album.id)).toEqual(["a", "b"]);
    for (let index = 0; index < 20; index += 1) {
      albums = upsertAlbum(albums, result(`plan-${index}`));
    }
    expect(albums).toHaveLength(22);
    expect(albums[0].id).toBe("plan-19");
    expect(albums.at(-1)?.id).toBe("b");
  });

  test("a removed album goes back to its place, once", () => {
    const at = (day: number) => new Date(Date.UTC(2026, 11, day));
    const albums = [3, 2, 1].reduceRight((list, day) => upsertAlbum(list, result(`p${day}`), at(day)), upsertAlbum([], { generatedAt: "none" }));
    const removed = albums[1];
    const restored = restoreAlbum(removeAlbum(albums, removed.id), removed);
    expect(restored).toEqual(albums);
    expect(restoreAlbum(restored, removed)).toEqual(albums);
  });

  test("plans without a plan body are not saved, and albums can be removed", () => {
    expect(upsertAlbum([], { generatedAt: "x", plan: null })).toEqual([]);
    expect(removeAlbum(upsertAlbum([], result("a")), "a")).toEqual([]);
  });

  test("knows whether a plan is already saved", () => {
    expect(hasAlbum([], result("a"))).toBe(false);
    expect(hasAlbum(upsertAlbum([], result("a")), result("a"))).toBe(true);
    expect(hasAlbum(upsertAlbum([], result("a")), result("b"))).toBe(false);
  });

  test("parsing drops malformed entries", () => {
    const good = upsertAlbum([], result("a"));
    expect(parseAlbums([...good, { id: 1 }, null, "x"])).toHaveLength(1);
    expect(parseAlbums("nope")).toEqual([]);
  });
});
