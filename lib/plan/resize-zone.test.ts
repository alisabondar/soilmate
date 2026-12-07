import { describe, expect, test } from "bun:test";
import { layoutToSvgModel } from "../garden-layout";
import type { Layout } from "../types";
import { resizeZone } from "./resize-zone";

const layout = {
  garden: { width: 10, height: 6 },
  beds: [{ id: "bed-1", name: "Bed 1", x: 1, y: 1, width: 8, height: 4, shape: "rect" }],
  plants: [
    { id: "a", name: "Kale", bedId: "bed-1", x: 2, y: 2, spacingInches: 18, quantity: 4, areaShare: 0.5 },
    { id: "b", name: "Basil", bedId: "bed-1", x: 6, y: 2, spacingInches: 12, quantity: 9, areaShare: 0.5 },
  ],
} as unknown as Layout;

const area = (next: Layout, id: string) => {
  const patch = layoutToSvgModel(next, 1, 0).plantPatches.find((item) => item.plantId === id);
  return patch ? patch.width * patch.height : 0;
};

describe("resizeZone", () => {
  test("gives the group the asked-for area and splits the rest among its bed-mates", () => {
    const next = resizeZone(layout, "a", 8);
    // Zones lose a little to paths, so shares are of the plantable area, not the raw bed.
    const shares = next.plants.map((p) => Number(p.areaShare));
    expect(shares[0] + shares[1]).toBeCloseTo(1, 5);
    expect(Math.abs(area(next, "a") - 8)).toBeLessThan(1);
    expect(area(next, "b")).toBeGreaterThan(area(next, "a"));
  });

  test("refills each resized group's quantity to its new zone", () => {
    const next = resizeZone(layout, "a", 8);
    const kale = next.plants.find((p) => p.id === "a")!;
    const basil = next.plants.find((p) => p.id === "b")!;
    expect(kale.quantity).toBeLessThan(4 + 1);
    expect(basil.quantity).toBeGreaterThan(9);
  });

  test("keeps at least a sliver for everyone and leaves the input untouched", () => {
    const next = resizeZone(layout, "a", 1000);
    expect(next.plants.find((p) => p.id === "b")?.areaShare).toBeGreaterThan(0);
    expect(layout.plants[0].areaShare).toBe(0.5);
  });

  test("a lone group always fills its bed", () => {
    const solo = { ...layout, plants: [layout.plants[0]] } as Layout;
    expect(resizeZone(solo, "a", 3).plants[0].areaShare).toBe(1);
  });
});
