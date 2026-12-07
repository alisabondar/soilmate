import { layoutToSvgModel } from "../garden-layout";
import type { Layout } from "../types";
import { zoneCapacity } from "./fill";

/** No group shrinks below this share of its bed, so a big ask never erases a neighbor. */
const MIN_SHARE = 0.05;

/**
 * Gives one plant group `squareFeet` of its bed. Its bed-mates share what's left in their
 * current proportions, and every group in the bed is refilled to its new zone's capacity.
 */
export function resizeZone(layout: Layout, plantId: string, squareFeet: number): Layout {
  const next = structuredClone(layout);
  const target = next.plants.find((plant) => plant.id === plantId);
  if (!target) return next;
  const mates = next.plants.filter((plant) => plant.bedId === target.bedId);
  const bed = next.beds.find((item) => item.id === target.bedId);
  if (!bed) return next;
  if (mates.length === 1) {
    target.areaShare = 1;
  } else {
    const patches = layoutToSvgModel(next, 1, 0).plantPatches;
    const areaOf = (id: string) => {
      const patch = patches.find((item) => item.plantId === id);
      return patch ? patch.width * patch.height : 0;
    };
    const bedArea = mates.reduce((sum, plant) => sum + areaOf(plant.id), 0) || bed.width * bed.height;
    const maxShare = 1 - MIN_SHARE * (mates.length - 1);
    const share = Math.min(maxShare, Math.max(MIN_SHARE, (Number(squareFeet) || 0) / bedArea));
    const others = mates.filter((plant) => plant.id !== plantId);
    const othersArea = others.reduce((sum, plant) => sum + areaOf(plant.id), 0) || others.length;
    target.areaShare = share;
    others.forEach((plant) => {
      const weight = (areaOf(plant.id) || 1) / othersArea;
      plant.areaShare = Math.max(MIN_SHARE, (1 - share) * weight);
    });
  }
  // Refill every group in the bed to the zone it now has.
  const resized = layoutToSvgModel(next, 1, 0).plantPatches;
  mates.forEach((plant) => {
    const patch = resized.find((item) => item.plantId === plant.id);
    if (patch) plant.quantity = zoneCapacity(patch.width, patch.height, plant.spacingInches, bed.shape);
  });
  return next;
}
