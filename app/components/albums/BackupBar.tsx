"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@soilmate/ui";
import { backupFileName, createBackup, isBackupKey } from "../../../lib/backup";
import "./albums.css";

function savedKeys(): string[] {
  const keys: string[] = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key && isBackupKey(key)) keys.push(key);
  }
  return keys;
}

/** Downloads everything saved on this device to a backup file; false when nothing is saved yet. */
export function downloadBackup(): boolean {
  const entries: Record<string, string> = {};
  for (const key of savedKeys()) {
    entries[key] = window.localStorage.getItem(key) ?? "null";
  }
  const backup = createBackup(entries);
  if (!Object.keys(backup.data).length) {
    return false;
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName();
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

/** "Download backup": everything saved on this device, as one file. */
export default function DownloadBackupButton() {
  const [note, setNote] = useState("");
  return (
    <span className="backup-download no-print">
      <Button
        variant="quiet"
        size="sm"
        onClick={() => setNote(downloadBackup() ? "" : "Nothing saved yet.")}
        title="Albums live in this browser only. Keep a copy, or move them to another device."
      >
        <Download size={16} aria-hidden="true" /> Download backup
      </Button>
      {note ? <span role="status">{note}</span> : null}
    </span>
  );
}
