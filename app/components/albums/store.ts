"use client";

import { useEffect, useState } from "react";
import { albumId, hasAlbum, parseAlbums, removeAlbum, restoreAlbum, upsertAlbum } from "../../../lib/saved-albums";
import type { SavedAlbum } from "../../../lib/saved-albums";
import { PLANNER_RESULT_KEY, writeSessionJson } from "../../../lib/session-storage";
import type { StoredPlannerResult } from "../../../lib/types";

const STORAGE_KEY = "soilmate_albums";
export const ALBUMS_EVENT = "soilmate:albums";

function loadAlbums(): SavedAlbum[] {
  try {
    return parseAlbums(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]"));
  } catch {
    return [];
  }
}

/** False when the browser wouldn't store them (storage full or disabled). */
function storeAlbums(albums: SavedAlbum[]): boolean {
  let stored = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
  } catch {
    // Storage full or disabled: the plan still lives in this tab's session.
    stored = false;
  }
  window.dispatchEvent(new Event(ALBUMS_EVENT));
  return stored;
}

/**
 * Saves (or updates) this plan on the device. Called whenever the results page stores it.
 * Says whether the album is new ("created") or was already saved ("updated"); null when there is
 * no plan or the browser wouldn't store it.
 */
export function saveAlbum(result: StoredPlannerResult): "created" | "updated" | null {
  if (!result.plan) {
    return null;
  }
  const albums = loadAlbums();
  const outcome = hasAlbum(albums, result) ? "updated" : "created";
  return storeAlbums(upsertAlbum(albums, result)) ? outcome : null;
}

export function deleteAlbum(id: string) {
  storeAlbums(removeAlbum(loadAlbums(), id));
}

/** Undoes deleteAlbum. */
export function putBackAlbum(album: SavedAlbum) {
  storeAlbums(restoreAlbum(loadAlbums(), album));
}

/** The saved copy of this garden, if there is one. */
export function savedCopy(result: StoredPlannerResult): StoredPlannerResult | undefined {
  return loadAlbums().find((album) => album.id === albumId(result))?.result;
}

/** Opens a saved album on the results page. */
export function openAlbum(album: SavedAlbum) {
  writeSessionJson(PLANNER_RESULT_KEY, album.result);
  window.location.assign("/planner/result");
}

export function useSavedAlbums(): SavedAlbum[] {
  const [albums, setAlbums] = useState<SavedAlbum[]>([]);
  useEffect(() => {
    const refresh = () => setAlbums(loadAlbums());
    refresh();
    window.addEventListener(ALBUMS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(ALBUMS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return albums;
}
