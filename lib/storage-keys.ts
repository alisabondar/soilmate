/**
 * Everything SoilMate saves in the browser uses the "soilmate_" prefix. Before the
 * rename (December 2026) the app was FloraScape and used "florascape_", so returning
 * users still have entries under the old prefix. `migrateLegacyStorage` moves them
 * once, before any store reads them (see instrumentation-client.ts).
 */

export const STORAGE_PREFIX = "soilmate_";
export const LEGACY_STORAGE_PREFIX = "florascape_";

/** The current name for a key saved before the rename, or null if it isn't one. */
export function currentKeyFor(legacyKey: string): string | null {
  return legacyKey.startsWith(LEGACY_STORAGE_PREFIX)
    ? STORAGE_PREFIX + legacyKey.slice(LEGACY_STORAGE_PREFIX.length)
    : null;
}

type KeyValueStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

/**
 * Copies each old-prefix entry to its new name when that name is still free, then
 * removes the old entry. An entry that can't be copied (storage full) is kept, so
 * nothing is lost and the next page load tries again. Returns how many moved.
 */
export function migrateLegacyStorage(storage: KeyValueStorage): number {
  // Collect first: removing entries while walking storage.key(index) would skip some.
  const renames: [legacyKey: string, key: string][] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const legacyKey = storage.key(index);
    const key = legacyKey ? currentKeyFor(legacyKey) : null;
    if (legacyKey && key) renames.push([legacyKey, key]);
  }

  let moved = 0;
  for (const [legacyKey, key] of renames) {
    const value = storage.getItem(legacyKey);
    if (value === null) continue;
    if (storage.getItem(key) === null) {
      try {
        storage.setItem(key, value);
        moved += 1;
      } catch {
        continue;
      }
    }
    storage.removeItem(legacyKey);
  }
  return moved;
}
