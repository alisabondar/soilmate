import { describe, expect, test } from "bun:test";
import type { Layout } from "../types";
import { applyAmounts, defaultAmounts, starterQuantity, zoneCapacities } from "./amounts";

const layout = {
  garden: { width: 10, height: 6 },
  beds: [{ id: "bed-1", name: "Bed 1", x: 1, y: 1, width: 8, height: 4, shape: "rect" }],
  plants: [
    { id: "t", name: "Tomato", bedId: "bed-1", x: 2, y: 2, spacingInches: 24, quantity: 4, areaShare: 0.5 },
    { id: "l", name: "Leaf Lettuce", bedId: "bed-1", x: 6, y: 2, spacingInches: 6, quantity: 60, areaShare: 0.5 },
  ],
} as unknown as Layout;

describe("starterQuantity", () => {
  test("caps by plant size and keeps about a third of what fits", () => {
    expect(starterQuantity(312, 24)).toBe(4); // big plants: at most 4
    expect(starterQuantity(300, 12)).toBe(12); // medium: at most 12
    expect(starterQuantity(990, 6)).toBe(24); // small: at most 24
    expect(starterQuantity(9, 6)).toBe(3); // a third of a small zone
    expect(starterQuantity(1, 24)).toBe(1); // never zero
  });
});

describe("applyAmounts", () => {
  test("starter shrinks every group but keeps the zones", () => {
    const next = applyAmounts(layout, "starter");
    const caps = zoneCapacities(layout);
    next.plants.forEach((plant) => {
      expect(plant.quantity).toBe(starterQuantity(caps.get(plant.id) as number, plant.spacingInches));
    });
    expect(next.plants.map((p) => p.areaShare)).toEqual([0.5, 0.5]);
  });

  test("ambitious fills each zone to capacity", () => {
    const next = applyAmounts(applyAmounts(layout, "starter"), "ambitious");
    const caps = zoneCapacities(layout);
    next.plants.forEach((plant) => expect(plant.quantity).toBe(caps.get(plant.id) as number));
  });
});

describe("defaultAmounts", () => {
  test("only 'going big' starts ambitious", () => {
    expect(defaultAmounts("first")).toBe("starter");
    expect(defaultAmounts("some")).toBe("starter");
    expect(defaultAmounts("big")).toBe("ambitious");
    expect(defaultAmounts(undefined)).toBe("starter");
  });
});
