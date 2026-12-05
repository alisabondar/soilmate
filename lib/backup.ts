/**
 * Backup files for everything SoilMate keeps in localStorage on this device:
 * saved albums, gardener progress, card stamps, season quests, and saved seasons.
 * Every one of those keys starts with "soilmate_", so a backup is simply those
 * keys and their parsed values. Each store still validates its own data when it
 * loads, so a hand-edited file can't break the app; this only checks the envelope.
 *
 * Backups made before the rename say `app: "florascape"` and use "florascape_"
 * keys; they still restore, with each key moved to its "soilmate_" name.
 */
import { currentKeyFor } from "./storage-keys";

export const BACKUP_APP = "soilmate";
/** The app name in backups made before the rename from FloraScape. */
export const LEGACY_BACKUP_APP = "florascape";
export const BACKUP_VERSION = 1;
/** Real backups are well under 1 MB; anything far larger isn't one of ours. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const KEY_PATTERN = /^soilmate_[a-z0-9_]+$/i;

export interface BackupFile {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  data: Record<string, unknown>;
}

export type ParsedBackup =
  | { ok: true; entries: Record<string, string>; count: number }
  | { ok: false; error: string };

export function isBackupKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

/** Builds a backup from raw localStorage entries (key → stored JSON string). */
export function createBackup(entries: Record<string, string>, now = new Date()): BackupFile {
  const data: Record<string, unknown> = {};
  for (const key of Object.keys(entries).sort()) {
    if (!isBackupKey(key)) continue;
    try {
      data[key] = JSON.parse(entries[key]);
    } catch {
      // A corrupt entry would fail to load here too; leave it out of the backup.
    }
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

export function backupFileName(now = new Date()): string {
  return `soilmate-backup-${now.toISOString().slice(0, 10)}.json`;
}

/** Checks a backup file's text and returns the entries to write back to localStorage. */
export function parseBackup(text: string): ParsedBackup {
  if (text.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: "That file is too large to be a SoilMate backup." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't a SoilMate backup (it isn't valid JSON)." };
  }
  const app = parsed && typeof parsed === "object" ? (parsed as { app?: unknown }).app : undefined;
  if (app !== BACKUP_APP && app !== LEGACY_BACKUP_APP) {
    return { ok: false, error: "That file isn't a SoilMate backup." };
  }
  const { version, data } = parsed as { version?: unknown; data?: unknown };
  if (version !== BACKUP_VERSION) {
    return { ok: false, error: "This backup was made by a different version of SoilMate." };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, error: "This backup has no saved data in it." };
  }
  const entries: Record<string, string> = {};
  const legacy: Record<string, string> = {};
  for (const [rawKey, value] of Object.entries(data)) {
    if (value === undefined) continue;
    if (isBackupKey(rawKey)) {
      entries[rawKey] = JSON.stringify(value);
      continue;
    }
    const key = currentKeyFor(rawKey);
    if (key && isBackupKey(key)) legacy[key] = JSON.stringify(value);
  }
  // A current key wins over an old one with the same name.
  for (const [key, value] of Object.entries(legacy)) {
    if (!(key in entries)) entries[key] = value;
  }
  const count = Object.keys(entries).length;
  if (!count) {
    return { ok: false, error: "This backup has no saved data in it." };
  }
  return { ok: true, entries, count };
}
