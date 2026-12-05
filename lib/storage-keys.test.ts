import { describe, expect, test } from "bun:test";
import { currentKeyFor, migrateLegacyStorage } from "./storage-keys";

/** A Map-backed stand-in for window.localStorage. */
function memoryStorage(initial: Record<string, string> = {}, { full = false } = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    get length() {
      return items.size;
    },
    key: (index: number) => [...items.keys()][index] ?? null,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (full) throw new Error("QuotaExceededError");
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
}

describe("storage keys", () => {
  test("maps old keys to the new prefix and leaves others alone", () => {
    expect(currentKeyFor("florascape_albums")).toBe("soilmate_albums");
    expect(currentKeyFor("florascape_album_abc_quests")).toBe("soilmate_album_abc_quests");
    expect(currentKeyFor("soilmate_albums")).toBeNull();
    expect(currentKeyFor("other_app")).toBeNull();
  });

  test("moves every saved garden, level and stamp to the new keys", () => {
    const storage = memoryStorage({
      florascape_albums: '[{"id":"a"}]',
      florascape_progress: '{"xp":120}',
      florascape_album_abc: '{"Basil":"planted"}',
      florascape_album_abc_quests: '["q1"]',
      florascape_garden_history: "[]",
      other_app: "keep",
    });
    expect(migrateLegacyStorage(storage)).toBe(5);
    expect(Object.fromEntries(storage.items)).toEqual({
      soilmate_albums: '[{"id":"a"}]',
      soilmate_progress: '{"xp":120}',
      soilmate_album_abc: '{"Basil":"planted"}',
      soilmate_album_abc_quests: '["q1"]',
      soilmate_garden_history: "[]",
      other_app: "keep",
    });
  });

  test("keeps data already saved under the new key and drops the old copy", () => {
    const storage = memoryStorage({ florascape_progress: '{"xp":1}', soilmate_progress: '{"xp":99}' });
    expect(migrateLegacyStorage(storage)).toBe(0);
    expect(Object.fromEntries(storage.items)).toEqual({ soilmate_progress: '{"xp":99}' });
  });

  test("runs once: a second pass finds nothing to move", () => {
    const storage = memoryStorage({ florascape_albums: "[]" });
    migrateLegacyStorage(storage);
    const after = Object.fromEntries(storage.items);
    expect(migrateLegacyStorage(storage)).toBe(0);
    expect(Object.fromEntries(storage.items)).toEqual(after);
  });

  test("keeps the old entry when the browser won't save the new one", () => {
    const storage = memoryStorage({ florascape_albums: '[{"id":"a"}]' }, { full: true });
    expect(migrateLegacyStorage(storage)).toBe(0);
    expect(Object.fromEntries(storage.items)).toEqual({ florascape_albums: '[{"id":"a"}]' });
  });
});
