import type { StoredPlannerResult } from "./types";

/** A plan kept on this device. */
export interface SavedAlbum {
  /** The plan's id: when it was generated. */
  id: string;
  savedAt: string;
  title: string;
  result: StoredPlannerResult;
}

export function albumId(result: StoredPlannerResult): string {
  return result.aiGeneratedAt || result.generatedAt;
}

/** "80205 · 2 raised beds · 6 plants", or a fallback when inputs are missing. */
export function albumTitle(result: StoredPlannerResult): string {
  const input = result.plannerInput;
  const kinds = result.plan ? new Set(result.plan.layout.plants.map((plant) => plant.name.toLowerCase())).size : 0;
  const count = input?.units.length ?? 0;
  const noun = input?.gardenType === "raised_beds" ? "raised bed" : input?.gardenType === "containers" ? "container" : "area";
  const areas = input?.gardenType === "in_ground" ? "in-ground plot" : `${count} ${noun}${count === 1 ? "" : "s"}`;
  return [input?.zipCode, areas, kinds ? `${kinds} plant${kinds === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ") || "Garden album";
}

/** True when this plan already has an album on the device. */
export function hasAlbum(albums: readonly SavedAlbum[], result: StoredPlannerResult): boolean {
  const id = albumId(result);
  return albums.some((album) => album.id === id);
}

/** Adds or updates the album for this plan (it moves to the front). None is ever dropped to make room. */
export function upsertAlbum(albums: readonly SavedAlbum[], result: StoredPlannerResult, now = new Date()): SavedAlbum[] {
  if (!result.plan) {
    return [...albums];
  }
  const id = albumId(result);
  const album: SavedAlbum = { id, savedAt: now.toISOString(), title: albumTitle(result), result };
  return [album, ...albums.filter((item) => item.id !== id)];
}

export function removeAlbum(albums: readonly SavedAlbum[], id: string): SavedAlbum[] {
  return albums.filter((album) => album.id !== id);
}

/** Puts a removed album back where it was: albums run newest first. */
export function restoreAlbum(albums: readonly SavedAlbum[], album: SavedAlbum): SavedAlbum[] {
  return [...albums.filter((item) => item.id !== album.id), album].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/** Keeps only entries that look like saved albums with a plan. */
export function parseAlbums(value: unknown): SavedAlbum[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is SavedAlbum => {
    if (!item || typeof item !== "object") return false;
    const album = item as Partial<SavedAlbum>;
    return (
      typeof album.id === "string" &&
      typeof album.savedAt === "string" &&
      typeof album.title === "string" &&
      Boolean(album.result && typeof album.result === "object" && (album.result as StoredPlannerResult).plan)
    );
  });
}
