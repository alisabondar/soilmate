"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Button, Card, Checkbox, Progress, SegmentedControl } from "@soilmate/ui";
import { countOf } from "../../../lib/count";
import { getPlantSectionSizes } from "../../../lib/garden-layout";
import { groupGuideByTiming, slugify, startingAmountLabel } from "../../../lib/garden-plan";
import { frostTonight } from "../../../lib/climate";
import { findPlantFacts } from "../../../lib/plant-facts";
import type { Plant, PlantSunNeeds, Stamp } from "../../../lib/types";
import { downloadBackup } from "../albums/BackupBar";
import BedEditor from "../BedEditor";
import { BADGES, XP_REWARDS } from "../../../lib/progress";
import { BadgeShelf, GardenerLevel, useEarnedBadgeCount } from "../progress/GardenerPanel";
import { recordProgress, showNotice } from "../progress/store";
import PixelSprite from "../PixelSprite";
import UndoButton from "../UndoButton";
import SeedPacketFan from "./SeedPacketFan";
import type { LookDashboardProps } from "./types";
import "../card-frame.art.css";
import "./album.css";
import "./album.art.css";

const STAMPS: { id: Stamp; label: string }[] = [
  { id: "planted", label: "Planted" },
  { id: "growing", label: "Growing" },
  { id: "harvested", label: "Harvested" },
];

const AMOUNTS = [
  { value: "starter", label: "Starter", title: "A manageable first planting" },
  { value: "ambitious", label: "Ambitious", title: "Every bed planted full" },
] as const;

type Rarity = "Easy" | "Patient" | "Common";
const RARITY_COLORS: Record<Rarity, { rar: string; bg: string }> = {
  Easy: { rar: "#2d6c8a", bg: "#e4f4d0" },
  Patient: { rar: "#a8541c", bg: "#ffe6c8" },
  Common: { rar: "#3f6b35", bg: "#d6eec4" },
};

const SUN_LABELS: Record<PlantSunNeeds, string> = {
  full_sun: "Full",
  partial_shade: "Part",
  shade: "Shade",
};

interface AlbumCard {
  name: string;
  quantity: number;
  firstGroup: Plant;
  rarity: Rarity;
  spacing: number;
  days: number | null;
  sun: string;
}

function formatMonthDay(value: string | null): string {
  if (!value) return "None recorded";
  const [month, day] = value.split("-").map(Number);
  if (!month || !day) return value;
  return new Date(2000, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function buildCards(plants: Plant[]): AlbumCard[] {
  const byName = new Map<string, AlbumCard>();
  for (const plant of plants) {
    if (plant.quantity <= 0) continue;
    const key = plant.name.trim().toLowerCase();
    const existing = byName.get(key);
    if (existing) {
      existing.quantity += plant.quantity;
      continue;
    }
    const facts = findPlantFacts(plant.name);
    const days = facts?.daysToMaturity ?? null;
    const rarity: Rarity = facts?.easyCare ? "Easy" : days !== null && days >= 90 ? "Patient" : "Common";
    byName.set(key, {
      name: plant.name,
      quantity: plant.quantity,
      firstGroup: plant,
      rarity,
      spacing: plant.spacingInches || facts?.spacingInches.min || 0,
      days,
      sun: SUN_LABELS[facts?.sunNeeds ?? plant.sunNeeds] ?? "Full",
    });
  }
  return [...byName.values()];
}

const LEVEL_TITLES: Record<string, string> = {
  now: "Plant now",
  next_month: "Next month",
  next_season: "Plant later",
};

/** The card's stats already show days to harvest, so the guide drops its "Ready in about N days." */
function withoutReadyIn(text: string): string {
  return text.replace(/\s*Ready in about \d+ days\.?/i, "").trim();
}

/** Quests shown before the list folds behind "Show all", and the XP each one is worth. */
const QUEST_PREVIEW = 6;
const QUEST_XP = XP_REWARDS["quest-done"];

/** A stage's title: the shared timing ("Plant this spring") when every plant in it agrees, else the generic one. */
function levelTitle(key: string, items: { timingLabel?: string }[]): string {
  const labels = new Set(items.map((item) => item.timingLabel?.trim()).filter(Boolean));
  if (key === "next_season" && labels.size === 1) return [...labels][0] as string;
  return LEVEL_TITLES[key] ?? key;
}

export default function AlbumDashboard({
  plan,
  climate,
  recommendedSetup,
  amounts,
  onAmountsChange,
  warning,
  inputSummary,
  editHref,
  canShuffle,
  onShuffle,
  undo,
  onCalendar,
  onPrint,
  onOpenGuide,
  onSwapPlant,
  onSwapZones,
  onLayoutChange,
  savedNote,
  stamps,
  quests,
  progressKey,
  onStamp,
  onQuest,
}: LookDashboardProps) {
  const cards = useMemo(() => buildCards(plan.layout.plants), [plan.layout.plants]);
  // The first save of a plan gets a quiet pop-up, not a banner.
  useEffect(() => {
    if (savedNote) showNotice("Saved to your albums");
  }, [savedNote]);
  const [showAllQuests, setShowAllQuests] = useState(false);
  const earnedBadges = useEarnedBadgeCount();

  const handleStamp = (name: string, stamp: Stamp) => {
    if (stamps[name] !== stamp) {
      // Each stamp pays out once per plant per garden, so toggling can't farm XP.
      const allHarvested =
        stamp === "harvested" && cards.every((card) => card.name.toLowerCase() === name || stamps[card.name.toLowerCase()] === "harvested");
      recordProgress({ kind: `stamp-${stamp}`, key: `stamp:${stamp}:${progressKey}:${name}`, detail: { allHarvested } });
    }
    onStamp(name, stamp);
  };

  // Planting quests: one per plant in the season map, ticked off as they're done.
  const handleQuest = (plantName: string) => {
    const id = plantName.toLowerCase();
    if (!quests.includes(id)) {
      recordProgress({ kind: "quest-done", key: `quest:${progressKey}:${id}` });
    }
    onQuest(id);
  };

  const collected = cards.filter((card) => stamps[card.name.toLowerCase()]).length;
  const levels = groupGuideByTiming(plan.plantingGuide);
  const totalPlants = cards.reduce((sum, card) => sum + card.quantity, 0);
  const headline = cards.length ? "Your garden set" : "Your garden album";

  const guideByName = useMemo(
    () => new Map(plan.plantingGuide.map((entry) => [entry.plantName.toLowerCase(), entry])),
    [plan.plantingGuide],
  );
  const sectionSizes = useMemo(() => getPlantSectionSizes(plan.layout), [plan.layout]);

  // Folded details (planting guides, editor) print open.
  useEffect(() => {
    const openAll = () => document.querySelectorAll<HTMLDetailsElement>(".album-dash details").forEach((item) => {
      item.open = true;
    });
    window.addEventListener("beforeprint", openAll);
    return () => window.removeEventListener("beforeprint", openAll);
  }, []);

  // Quests read like a to-do list: one row each, long seasons fold behind "Show all".
  const questCount = levels.reduce((total, level) => total + level.items.length, 0);
  const questsDone = levels.reduce(
    (total, level) => total + level.items.filter((item) => quests.includes(item.plantName.toLowerCase())).length,
    0,
  );
  const foldsQuests = questCount > QUEST_PREVIEW;
  let questsShown = 0;
  const questsBox = (
    <Card asChild className="album-box">
      <section aria-labelledby="album-season-title">
        <div className="album-box-head">
          <h3 id="album-season-title">Season quests</h3>
          <span className="album-box-meta">+{QUEST_XP} XP each</span>
        </div>
        {levels.length ? (
          <div className="album-stages">
            {levels.map((level) => {
              const items = showAllQuests ? level.items : level.items.slice(0, Math.max(0, QUEST_PREVIEW - questsShown));
              questsShown += items.length;
              if (!items.length) return null;
              const verb = level.key === "now" ? "Plant" : level.key === "next_month" ? "Get ready to plant" : "Plan to plant";
              return (
                <div key={level.key} className="album-stage">
                  <h4 className="album-stage-title px">{levelTitle(level.key, level.items)}</h4>
                  <ul className="album-quests">
                    {items.map((item) => {
                      const done = quests.includes(item.plantName.toLowerCase());
                      return (
                        <li key={item.plantName}>
                          <Checkbox
                            checked={done}
                            onCheckedChange={() => handleQuest(item.plantName)}
                            label={<span className={done ? "album-quest-done" : undefined}>{verb} {item.plantName}</span>}
                          >
                            <span className={`album-quest-xp px${done ? " is-earned" : ""}`} aria-hidden="true">+{QUEST_XP}</span>
                          </Checkbox>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="album-box-empty">No planting windows yet.</p>
        )}
        {questCount ? (
          <div className="album-quests-foot">
            {foldsQuests ? (
              <Button
                variant="text"
                className="album-quests-more no-print"
                aria-expanded={showAllQuests}
                onClick={() => setShowAllQuests((open) => !open)}
              >
                {showAllQuests ? "Show fewer" : `Show all ${questCount} quests`}
              </Button>
            ) : null}
            <div className="album-quests-progress">
              <div className="album-quests-bar">
                <Progress label="Season quests done" value={(questsDone / questCount) * 100} />
              </div>
              <span className="px">
                {questsDone === questCount ? "All quests done!" : `${(questCount - questsDone) * QUEST_XP} XP left to earn`}
              </span>
            </div>
          </div>
        ) : null}
      </section>
    </Card>
  );

  // The toolbar itself, not its first button: a second Enter on Undo would press Shuffle.
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const focusToolbar = useCallback(() => toolbarRef.current?.focus({ preventScroll: true }), []);

  return (
    <section className="album-dash" aria-labelledby="album-headline">
      <div ref={toolbarRef} tabIndex={-1} className="album-toolbar no-print" role="toolbar" aria-label="Plan actions">
        {/* First, because the row is filled from the right: Shuffle stays where it is. Narrower screens show it last. */}
        <UndoButton undo={undo} className="album-undo" onGone={focusToolbar} />
        {canShuffle ? (
          <Button variant="secondary" onClick={onShuffle}>Shuffle</Button>
        ) : null}
        <Button variant="secondary" onClick={onCalendar}>Add to calendar</Button>
        <Button variant="secondary" onClick={onPrint}>Print</Button>
        <Button variant="secondary" onClick={() => downloadBackup()}>Download backup</Button>
        <Button variant="ghost" asChild><a href={editHref}>Edit inputs</a></Button>
      </div>

      {/* 1. The spread: what this plan is (top) and the garden itself, full width, below it. */}
      <Card variant="sheet" className="album-binder">
        <div className="album-page">
          <header className="album-head">
            <div className="album-head-text">
              <h1 id="album-headline" className="album-headline">{headline}</h1>
              {cards.length ? (
                <p className="album-tally">
                  <strong>{cards.length} {cards.length === 1 ? "packet" : "packets"}</strong> to plant,{" "}
                  <strong>{totalPlants.toLocaleString()} {totalPlants === 1 ? "plant" : "plants"}</strong> to grow
                </p>
              ) : null}
              {inputSummary ? (
                <p className="album-inputs">
                  {inputSummary}
                  {recommendedSetup ? <> · <strong>Best fit: {recommendedSetup}</strong></> : null}
                </p>
              ) : null}
              {amounts && onAmountsChange ? (
                <div className="album-amounts no-print">
                  <SegmentedControl label="How many plants" value={amounts} onValueChange={onAmountsChange} options={AMOUNTS} />
                </div>
              ) : null}
            </div>
            <SeedPacketFan
              packets={cards.map((card) => ({ name: card.name, quantity: card.quantity, ...RARITY_COLORS[card.rarity] }))}
            />
          </header>
          {/* Starter plans all share one generic summary, so only an AI plan's own summary is shown. */}
          {plan.summary && !warning ? <p className="album-lead">{plan.summary}</p> : null}
          {climate ? (
            <dl className="album-turf" aria-label="Home turf">
              <div><dt>Zone</dt><dd className="px">{climate.hardinessZone || "Unknown"}</dd></div>
              {climate.frost ? (
                <>
                  <div><dt>Last frost</dt><dd className="px">{formatMonthDay(climate.frost.lastSpringFrost)}</dd></div>
                  <div><dt>First frost</dt><dd className="px">{formatMonthDay(climate.frost.firstFallFrost)}</dd></div>
                  <div><dt>Season</dt><dd className="px">{climate.frost.growingSeasonDays} days</dd></div>
                </>
              ) : null}
            </dl>
          ) : null}
          {frostTonight(climate?.forecast) ? (
            <p className="album-frost">Frost is in the forecast. Cover tender plants tonight.</p>
          ) : null}
        </div>

        <div className="album-page">
          <section aria-labelledby="album-plot-title">
            <h2 id="album-plot-title" className="album-page-title">Your garden</h2>
            <BedEditor
              layout={plan.layout}
              alternatives={plan.alternatives}
              onLayoutChange={onLayoutChange}
              onSwapPlant={onSwapPlant}
              onSwapZones={onSwapZones}
              undo={undo}
              onZoneSelect={onOpenGuide}
              climate={climate}
              collapsible
            />
          </section>
        </div>
      </Card>

      {/* 2. The cards: one per plant, each with its own planting guide. */}
      <section className="album-cards-section" aria-labelledby="album-cards-title">
        <h2 id="album-cards-title" className="album-section-title">Plant cards</h2>
        <ul className="album-sleeves">
          {cards.map((card) => {
            const colors = RARITY_COLORS[card.rarity];
            const key = card.name.toLowerCase();
            const active = stamps[key];
            const activeLabel = STAMPS.find((s) => s.id === active)?.label;
            const guide = guideByName.get(key);
            const sizes = sectionSizes[key] || [];
            const style = { "--rar": colors.rar, "--bg": colors.bg } as CSSProperties;
            return (
              <li key={key} className="card-frame album-card" data-surface="day" style={style}>
                <span className="album-rarity px">{card.rarity}</span>
                {activeLabel ? <span className={`album-stamp-mark is-${active}`} aria-hidden="true">{activeLabel}</span> : null}
                <div className="album-art" aria-hidden="true">
                  <PixelSprite plantName={card.name} motion="still" />
                </div>
                <h3 className="album-card-name">{card.name}</h3>
                <p className="album-ct">
                  {countOf(card.quantity, "plant")} — {startingAmountLabel(card.name, card.quantity)}
                </p>
                {guide ? <p className="album-when px">{guide.timingLabel}</p> : null}
                <dl className="album-stats">
                  <dt>Spacing</dt>
                  <dd className="px">{card.spacing} in</dd>
                  <dt>Harvest</dt>
                  <dd className="px">{card.days ? `~${card.days} days` : "Varies"}</dd>
                  <dt>Sun</dt>
                  <dd className="px">{card.sun}</dd>
                </dl>
                {guide ? (
                  <details className="album-guide" id={`guide-${slugify(card.name)}`}>
                    <summary>Planting guide</summary>
                    <p>{withoutReadyIn(guide.timingDetails)}</p>
                    <dl>
                      <dt>Sow</dt>
                      <dd>{guide.sowingAmount || `Sow a few extra; thin to ${card.quantity}.`}</dd>
                      {sizes.length ? (
                        <>
                          <dt>Space</dt>
                          <dd>{sizes.map((size) => `${size.width} × ${size.height} ft${plan.layout.beds.length > 1 ? ` in ${size.bedName}` : ""}`).join("; ")}</dd>
                        </>
                      ) : null}
                      {guide.plantingDepth ? (<><dt>Depth</dt><dd>{guide.plantingDepth}</dd></>) : null}
                      {guide.watering ? (<><dt>Watering</dt><dd>{guide.watering}</dd></>) : null}
                    </dl>
                    {guide.notes ? <p className="album-guide-note">{guide.notes}</p> : null}
                  </details>
                ) : null}
                <div className="album-stamps no-print" role="group" aria-label={`${card.name} progress`}>
                  {STAMPS.map((stamp) => (
                    <button
                      key={stamp.id}
                      type="button"
                      className="album-stamp"
                      aria-pressed={active === stamp.id}
                      onClick={() => handleStamp(key, stamp.id)}
                    >
                      {stamp.label}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 3. Season progress: a level banner, then quests beside badges, then the finished set. */}
      <section className="album-season" aria-labelledby="album-season-heading">
        <h2 id="album-season-heading" className="album-section-title">Season progress</h2>

        <Card className="album-hero">
          <GardenerLevel />
          <ul className="album-hero-stats">
            <li>
              <strong className="px">{questsDone}<small>/{questCount}</small></strong>
              <span>Quests done</span>
            </li>
            <li>
              <strong className="px">{collected}<small>/{cards.length}</small></strong>
              <span>Cards stamped</span>
            </li>
            <li>
              <strong className="px">{earnedBadges}<small>/{BADGES.length}</small></strong>
              <span>Badges</span>
            </li>
            <li>
              <strong className="px">{totalPlants.toLocaleString()}</strong>
              <span>Plants to grow</span>
            </li>
          </ul>
        </Card>

        <div className="album-lower">
          {questsBox}
          <BadgeShelf />
        </div>

        {/* The whole set fully grown, the only moving sprites on the page. */}
        <Card asChild className="album-box">
          <section aria-labelledby="album-totals-title">
            <div className="album-box-head">
              <h3 id="album-totals-title">Your set at harvest</h3>
              <span className="album-box-meta">Stamp each card as you plant to earn XP</span>
            </div>
            <ul className="album-totals">
              {cards.map((card, index) => (
                <li key={card.name} className={stamps[card.name.toLowerCase()] ? "stamped" : undefined}>
                  <PixelSprite plantName={card.name} motion="sway" delay={index * 0.2} />
                  <span className="album-totals-count px">×{card.quantity}</span>
                  <span className="album-totals-name">{card.name}</span>
                </li>
              ))}
            </ul>
          </section>
        </Card>
      </section>
    </section>
  );
}
