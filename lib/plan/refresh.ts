import { findPlantFacts } from "../plant-facts";
import type { ClimateContext, GuideEntry } from "../types";
import { plantingWindowFromFacts } from "./fill";

const DAY_MS = 86400000;
/** How long a plan's own timing stands when the season hasn't moved on. */
const OWN_TIMING_DAYS = 14;

/**
 * The planting guide as of today. A plan stores its timing from the day it was made; this keeps that
 * wording while it still holds, and works it out again once the season has moved on.
 */
export function refreshGuideTiming(
  guide: GuideEntry[],
  climate: ClimateContext | null | undefined,
  plannedAt: Date,
  today: Date = new Date(),
): GuideEntry[] {
  const isRecent = today.getTime() - plannedAt.getTime() < OWN_TIMING_DAYS * DAY_MS;
  return guide.map((entry) => {
    const fact = findPlantFacts(entry.plantName);
    if (!fact) {
      return entry;
    }
    const then = plantingWindowFromFacts(fact, climate, plannedAt);
    const now = plantingWindowFromFacts(fact, climate, today);
    const stillHolds = then.timingLabel === now.timingLabel && (isRecent || entry.whenToPlant === now.whenToPlant);
    return stillHolds ? entry : { ...entry, ...now };
  });
}
