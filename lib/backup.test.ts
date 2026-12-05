import { describe, expect, test } from "bun:test";
import { backupFileName, createBackup, MAX_BACKUP_BYTES, parseBackup } from "./backup";

const now = new Date("2026-12-04T12:00:00Z");

describe("backup", () => {
  test("round-trips SoilMate keys and skips everything else", () => {
    const backup = createBackup(
      {
        soilmate_albums: JSON.stringify([{ id: "a" }]),
        soilmate_progress: JSON.stringify({ xp: 120 }),
        soilmate_album_abc_quests: JSON.stringify(["q1"]),
        soilmate_broken: "{not json",
        other_app: JSON.stringify({ secret: true }),
      },
      now,
    );
    expect(backup.app).toBe("soilmate");
    expect(Object.keys(backup.data)).toEqual([
      "soilmate_album_abc_quests",
      "soilmate_albums",
      "soilmate_progress",
    ]);
    expect(backup.exportedAt).toBe("2026-12-04T12:00:00.000Z");

    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed).toEqual({
      ok: true,
      count: 3,
      entries: {
        soilmate_album_abc_quests: '["q1"]',
        soilmate_albums: '[{"id":"a"}]',
        soilmate_progress: '{"xp":120}',
      },
    });
  });

  test("names the file by date", () => {
    expect(backupFileName(now)).toBe("soilmate-backup-2026-12-04.json");
  });

  test("rejects files that aren't backups", () => {
    expect(parseBackup("hello").ok).toBe(false);
    expect(parseBackup("null").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "other", version: 1, data: {} })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "soilmate", version: 2, data: { soilmate_x: 1 } })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: "soilmate", version: 1, data: [] })).ok).toBe(false);
    expect(parseBackup("x".repeat(MAX_BACKUP_BYTES + 1)).ok).toBe(false);
  });

  test("ignores keys outside SoilMate's namespace", () => {
    const parsed = parseBackup(JSON.stringify({ app: "soilmate", version: 1, data: { token: "x", soilmate_progress: { xp: 1 } } }));
    expect(parsed).toEqual({ ok: true, count: 1, entries: { soilmate_progress: '{"xp":1}' } });
    expect(parseBackup(JSON.stringify({ app: "soilmate", version: 1, data: { token: "x" } })).ok).toBe(false);
  });

  // Exactly what the app wrote before the rename (lib/backup.ts at commit e0728a4).
  const legacyBackup = {
    app: "florascape",
    version: 1,
    exportedAt: "2026-12-01T12:00:00.000Z",
    data: {
      florascape_album_abc: { Basil: "planted" },
      florascape_album_abc_quests: ["q1"],
      florascape_albums: [{ id: "a" }],
      florascape_garden_history: [],
      florascape_progress: { xp: 120 },
    },
  };

  test("restores a backup made before the rename under the new keys", () => {
    expect(parseBackup(JSON.stringify(legacyBackup))).toEqual({
      ok: true,
      count: 5,
      entries: {
        soilmate_album_abc: '{"Basil":"planted"}',
        soilmate_album_abc_quests: '["q1"]',
        soilmate_albums: '[{"id":"a"}]',
        soilmate_garden_history: "[]",
        soilmate_progress: '{"xp":120}',
      },
    });
  });

  test("still rejects old backups with the wrong version or no data", () => {
    expect(parseBackup(JSON.stringify({ ...legacyBackup, version: 2 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...legacyBackup, data: { token: "x" } })).ok).toBe(false);
  });

  test("prefers a new key over an old one with the same name", () => {
    const parsed = parseBackup(
      JSON.stringify({ app: "soilmate", version: 1, data: { florascape_progress: { xp: 1 }, soilmate_progress: { xp: 9 } } }),
    );
    expect(parsed).toEqual({ ok: true, count: 1, entries: { soilmate_progress: '{"xp":9}' } });
  });
});
