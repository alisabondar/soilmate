/** What to do in a saved garden right now, for the albums page. */
import { dayOfYear, plantingWindowFromFacts } from "./plan/fill";
import { refreshGuideTiming } from "./plan/refresh";
import { findPlantFacts } from "./plant-facts";
import { albumId } from "./saved-albums";
import { followUpSeason, plantSeason, seasonFrom, seasonStage } from "./season";
import type { PlantSeason } from "./season";
import type { ClimateContext, Plant, StoredPlannerResult } from "./types";

export interface MonthJobs {
  /** 0 = Jan. */
  month: number;
  /** Plant names, each listed once. */
  plant: string[];
  pick: string[];
  /** Something is in the ground, but not ready yet. */
  growing: boolean;
  /** With nothing to do and nothing growing: the month planting starts next (this same month means next year). */
  plantingStarts: number | null;
}

// A crop that finishes in November or later leaves no time for another.
const LAST_MONTH_BEFORE_FOLLOW_UP = 9;

/**
 * This year's season for a plant. Nothing was in the ground before the garden was made: a plant whose usual
 * month had passed by then starts that day if `late` says it went in anyway, and otherwise waits for next
 * year (null).
 */
function seasonThisYear(plant: Plant, climate: ClimateContext | null | undefined, made: Date, today: Date, late: boolean): PlantSeason | null {
  const usual = plantSeason(plant, climate);
  if (made.getFullYear() !== today.getFullYear() || made.getMonth() <= usual.plantMonth) {
    return usual;
  }
  const fact = findPlantFacts(plant.name);
  const inTime = late || (fact && plantingWindowFromFacts(fact, climate ?? null, made).whenToPlant === "now");
  return inTime ? seasonFrom(plant.id, plant.name, dayOfYear(made), climate) : null;
}

export function thisMonth(result: StoredPlannerResult, today: Date = new Date()): MonthJobs {
  const { plan, climate } = result;
  const month = today.getMonth();
  const plants = (plan?.layout.plants ?? []).filter((plant) => plant.quantity > 0);
  const made = new Date(albumId(result));
  const guide = plan?.plantingGuide ?? [];
  /** Plants the plan itself said to plant right away, on the day it was made. */
  const dueWhenMade = new Set(guide.filter((entry) => entry.whenToPlant === "now").map((entry) => entry.plantName.toLowerCase()));
  // The planting guide's own answer, so this never disagrees with its "Plant now".
  const dueNow = new Set(
    refreshGuideTiming(guide, climate, made, today)
      .filter((entry) => entry.whenToPlant === "now" && findPlantFacts(entry.plantName))
      .map((entry) => entry.plantName.toLowerCase()),
  );
  // Stamps have no date of their own: they belong to the year the garden was last changed.
  const stamps = new Date(result.updatedAt ?? albumId(result)).getFullYear() === today.getFullYear() ? result.stamps ?? {} : {};

  const plant = new Set<string>();
  const pick = new Set<string>();
  let growing = false;
  /** How many months until each plant is next due. */
  const waits: number[] = [];
  for (const group of plants) {
    const name = group.name.toLowerCase();
    const stamp = stamps[name];
    // Twelve months, not none, for a plant whose month is this one: it's only asked when nothing is due now.
    waits.push((plantSeason(group, climate).plantMonth - month + 12) % 12 || 12);
    // A stamp proves it's in the ground, whatever the guide said.
    const first = seasonThisYear(group, climate, made, today, Boolean(stamp) || dueWhenMade.has(name));
    if (!first) continue;
    const next = group.followUp && first.endMonth <= LAST_MONTH_BEFORE_FOLLOW_UP ? followUpSeason(first, group.followUp.name, climate) : null;
    if (group.followUp && next && month >= next.plantMonth) {
      // Follow-up crops have no card, so no stamp either.
      const stage = seasonStage(next, month);
      if (stage === "planted") plant.add(group.followUp.name);
      else if (stage === "harvest") pick.add(group.followUp.name);
      else if (stage === "growing") growing = true;
      continue;
    }
    if (next && next.plantMonth > month) waits.push(next.plantMonth - month);
    const stage = seasonStage(first, month);
    if (stamp === "harvested" || stage === "done") continue;
    if (stage === "harvest") pick.add(group.name);
    else if (!stamp && (stage === "planted" || dueNow.has(name))) plant.add(group.name);
    else if (stamp || stage === "growing") growing = true;
  }

  const quiet = !plant.size && !pick.size && !growing && waits.length > 0;
  return { month, plant: [...plant], pick: [...pick], growing, plantingStarts: quiet ? (month + Math.min(...waits)) % 12 : null };
}
