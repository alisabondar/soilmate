/**
 * Card stamps and season quests belong to the garden itself (StoredPlannerResult), so they
 * survive swaps and shuffles, and are saved, removed and restored along with its album.
 */
import { albumId } from "./saved-albums";
import type { GardenPlan, Stamp, StoredPlannerResult } from "./types";

export function isStamp(value: unknown): value is Stamp {
  return value === "planted" || value === "growing" || value === "harvested";
}

/** The progress fields of a brand-new garden. */
export function startProgress(id: string): Required<Pick<StoredPlannerResult, "stamps" | "quests" | "progressKey">> {
  return { stamps: {}, quests: [], progressKey: id };
}

function hashString(value: string): string {
  let hash = 5381;
  for (let i = 0; i < value.length; i += 1) hash = ((hash << 5) + hash + value.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

/** Where stamps were kept before December 2026: under a hash of the plan's plant names. */
export function legacyProgressKey(plan: GardenPlan): string {
  const names = new Set(plan.layout.plants.filter((plant) => plant.quantity > 0).map((plant) => plant.name.trim().toLowerCase()));
  return `soilmate_album_${hashString([...names].sort().join("|"))}`;
}

/**
 * The garden with its stamps and quests. One saved before they moved into the garden picks them up
 * from their old place, and keeps the old key for XP so nothing it already earned pays twice.
 */
export function loadGardenProgress(result: StoredPlannerResult, readStored: (key: string) => unknown): StoredPlannerResult {
  if (!result.plan || result.progressKey) {
    return result;
  }
  const progressKey = legacyProgressKey(result.plan);
  const stamps = readStored(progressKey);
  const quests = readStored(`${progressKey}_quests`);
  return {
    ...result,
    progressKey,
    stamps: Object.fromEntries(
      Object.entries(stamps && typeof stamps === "object" ? stamps : {}).filter((item): item is [string, Stamp] => isStamp(item[1])),
    ),
    quests: Array.isArray(quests) ? quests.filter((item): item is string => typeof item === "string") : [],
  };
}

/** Stamps a plant's card, replacing its last stamp; the same stamp again clears it. */
export function toggleStamp(result: StoredPlannerResult, plantName: string, stamp: Stamp): StoredPlannerResult {
  const key = plantName.toLowerCase();
  const stamps = { ...result.stamps };
  if (stamps[key] === stamp) delete stamps[key];
  else stamps[key] = stamp;
  return { ...result, stamps };
}

export function toggleQuest(result: StoredPlannerResult, plantName: string): StoredPlannerResult {
  const key = plantName.toLowerCase();
  const quests = result.quests ?? [];
  return { ...result, quests: quests.includes(key) ? quests.filter((item) => item !== key) : [...quests, key] };
}

/**
 * Which copy of a garden to show: the tab's own, or the saved one when that was changed later. Phones
 * bring back old tabs with old copies, which would otherwise overwrite newer stamps.
 */
export function newerResult(tab: StoredPlannerResult, saved: StoredPlannerResult | undefined): StoredPlannerResult {
  return saved && albumId(saved) === albumId(tab) && (saved.updatedAt ?? "") > (tab.updatedAt ?? "") ? saved : tab;
}
