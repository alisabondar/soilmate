"use client";

import { Progress } from "@soilmate/ui";
import { levelFor } from "../../../lib/progress";
import { useGardenerProgress } from "./store";
import "../site/site.css";

/** Compact "Lv 3 · Seedling Sitter" chip with an XP bar, for the top bar. */
export default function LevelBadge() {
  const progress = useGardenerProgress();
  const level = levelFor(progress.xp);
  return (
    <div
      className="level-badge"
      title={level.next ? `${progress.xp} XP · ${level.xpToNext} XP to ${level.next.title}` : `${progress.xp} XP · top level`}
    >
      <span className="level-badge-num px">Lv {level.level}</span>
      <span className="level-badge-title">{level.title}</span>
      <div className="level-badge-bar">
        <Progress size="sm" label={`Gardener level ${level.level}, ${level.title}`} value={level.progress * 100} />
      </div>
    </div>
  );
}
