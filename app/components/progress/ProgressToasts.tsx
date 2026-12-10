"use client";

import { useEffect, useState } from "react";
import { levelFor } from "../../../lib/progress";
import type { AwardResult } from "../../../lib/progress";
import { NOTICE_EVENT, PROGRESS_EVENT } from "./store";
import "./progress.css";

interface Toast {
  id: number;
  text: string;
  kind: "xp" | "level" | "badge" | "notice";
}

/** Short pop-ups for XP, level-ups, new badges and quiet notices. Announced politely to screen readers. */
export default function ProgressToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let nextId = 1;
    function onProgress(event: Event) {
      const result = (event as CustomEvent<AwardResult | undefined>).detail;
      // Plain "progress changed" signals (no award attached) only refresh the level badge.
      if (!result) return;
      const added: Toast[] = [];
      if (result.xpGained > 0) added.push({ id: nextId++, text: `+${result.xpGained} XP`, kind: "xp" });
      if (result.leveledUp) {
        const level = levelFor(result.state.xp);
        added.push({ id: nextId++, text: `Level up! Level ${level.level} · ${level.title}`, kind: "level" });
      }
      result.newBadges.forEach((badge) => added.push({ id: nextId++, text: `Badge: ${badge.title}`, kind: "badge" }));
      if (!added.length) return;
      setToasts((current) => [...current, ...added].slice(-4));
      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => !added.some((item) => item.id === toast.id)));
      }, 3600);
    }
    function onNotice(event: Event) {
      const text = (event as CustomEvent<string>).detail;
      if (!text) return;
      const toast: Toast = { id: nextId++, text, kind: "notice" };
      // The same notice twice in a row (e.g. an effect re-running) shows once.
      setToasts((current) =>
        current.some((item) => item.kind === "notice" && item.text === text) ? current : [...current, toast].slice(-4),
      );
      window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), 4000);
    }
    window.addEventListener(PROGRESS_EVENT, onProgress);
    window.addEventListener(NOTICE_EVENT, onNotice);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, onProgress);
      window.removeEventListener(NOTICE_EVENT, onNotice);
    };
  }, []);

  return (
    <div className="progress-toasts no-print" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <p key={toast.id} className={`progress-toast ${toast.kind}`}>
          {toast.text}
        </p>
      ))}
    </div>
  );
}
