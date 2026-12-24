"use client";

import { Card, Progress } from "@soilmate/ui";
import { BADGES, levelFor } from "../../../lib/progress";
import { useGardenerProgress } from "./store";
import "./progress.css";

/** Level ring, title, and XP toward the next level: the left half of the progress banner. */
export function GardenerLevel() {
  const progress = useGardenerProgress();
  const level = levelFor(progress.xp);
  return (
    <div className="gardener-level">
      <span className="gardener-level-num px" aria-hidden="true">
        {level.level}
      </span>
      <div className="gardener-level-text">
        <p className="gardener-kicker px">Level {level.level}</p>
        <h3 className="gardener-title">{level.title}</h3>
        <Progress label="Progress to the next level" value={level.progress * 100} />
        <p className="gardener-xp px">
          {progress.xp} XP{level.next ? ` · ${level.xpToNext} to ${level.next.title}` : " · top level"}
        </p>
      </div>
    </div>
  );
}

/** The badge case: every badge in a fixed 3 × 3 grid, locked ones faded. */
export function BadgeShelf() {
  const progress = useGardenerProgress();
  return (
    <Card asChild className="album-box">
      <section aria-labelledby="gardener-badges-title">
        <div className="album-box-head">
          <h3 id="gardener-badges-title">Badges</h3>
          <span className="album-box-meta">Earn them as your garden grows</span>
        </div>
        <ul className="gardener-badges">
          {BADGES.map((badge) => {
            const earned = progress.badges.includes(badge.id);
            return (
              <li key={badge.id} className={earned ? "gardener-badge" : "gardener-badge is-locked"} title={badge.description}>
                <span className="gardener-badge-icon" aria-hidden="true">
                  {earned ? "★" : "?"}
                </span>
                <span>{badge.title}</span>
                <span className="visually-hidden">{earned ? `earned: ${badge.description}` : `locked: ${badge.description}`}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </Card>
  );
}

/** How many badges are earned, for the banner's stat tiles. */
export function useEarnedBadgeCount(): number {
  return useGardenerProgress().badges.filter((id) => BADGES.some((badge) => badge.id === id)).length;
}
