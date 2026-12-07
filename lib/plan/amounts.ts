import { layoutToSvgModel } from "../garden-layout";
import type { AmountsMode, ExperienceLevel, Layout } from "../types";
import { zoneCapacity } from "./fill";

/** How many plants fit each group's zone, by plant id. */
export function zoneCapacities(layout: Layout): Map<string, number> {
  const beds = new Map(layout.beds.map((bed) => [bed.id, bed]));
  const plants = new Map(layout.plants.map((plant) => [plant.id, plant]));
  const capacities = new Map<string, number>();
  layoutToSvgModel(layout, 1, 0).plantPatches.forEach((patch) => {
    const plant = plants.get(patch.plantId);
    if (plant) {
      capacities.set(plant.id, zoneCapacity(patch.width, patch.height, plant.spacingInches, beds.get(plant.bedId)?.shape));
    }
  });
  return capacities;
}

/**
 * A household-sized amount for a zone that fits `capacity` plants: about a third of it,
 * and at most 4 big plants (18 in+ apart), 12 medium ones, or 24 small ones.
 */
export function starterQuantity(capacity: number, spacingInches: number): number {
  const cap = spacingInches >= 18 ? 4 : spacingInches >= 10 ? 12 : 24;
  return Math.max(1, Math.min(capacity, cap, Math.ceil(capacity / 3)));
}

/** Sets every group's quantity for Starter or Ambitious amounts; zones stay where they are. */
export function applyAmounts(layout: Layout, mode: AmountsMode): Layout {
  const capacities = zoneCapacities(layout);
  return {
    ...layout,
    plants: layout.plants.map((plant) => {
      const capacity = capacities.get(plant.id);
      if (!capacity) return plant;
      return {
        ...plant,
        quantity: mode === "ambitious" ? capacity : starterQuantity(capacity, plant.spacingInches),
      };
    }),
  };
}

/** Only "Going big this year" starts with every bed full. */
export function defaultAmounts(level: ExperienceLevel | undefined): AmountsMode {
  return level === "big" ? "ambitious" : "starter";
}
