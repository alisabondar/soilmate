import type { UndoAction } from "../UndoButton";
import type { AmountsMode, ClimateContext, GardenPlan, Layout, Plant, PlannerInput, Stamp } from "../../../lib/types";

/**
 * What the Collector's Album dashboard receives. It replaces the top of the results page
 * and holds the bed editor; the sections below (guide, tips, shopping, …) stay shared.
 */
export interface LookDashboardProps {
  plan: GardenPlan;
  climate: ClimateContext | null;
  plannerInput: PlannerInput | undefined;
  /** Starter (household-sized) or Ambitious (beds planted full) amounts, and how to switch. */
  amounts?: AmountsMode;
  onAmountsChange?: (amounts: AmountsMode) => void;
  /** For "recommend the best setup" plans: the setup chosen, e.g. "Raised beds". */
  recommendedSetup?: string;
  /** "AI plan · Gemini", "Starter plan", or "Saved result". */
  sourceLabel: string;
  /** Shown when the plan fell back to the starter plan, etc. */
  warning: string;
  /** One-line summary of the inputs, e.g. "80205 · 2 raised beds · 8×4, 6×3 ft". */
  inputSummary: string;
  editHref: string;
  canShuffle: boolean;
  onShuffle: () => void;
  /** Takes back the latest change to the plants. */
  undo?: UndoAction;
  onCalendar: () => void;
  onPrint: () => void;
  onSwapPlant: (plantId: string, plantName: string) => void;
  onSwapZones: (firstId: string, secondId: string) => void;
  onLayoutChange: (layout: Layout) => void;
  /** Scrolls to the plant's planting-guide card. */
  onOpenGuide: (plant: Plant) => void;
  /** True the first time this plan lands in the albums (and the browser stored it): show the saved note. */
  savedNote: boolean;
  /** Card stamps and finished quests, by lowercase plant name; progressKey names the garden in XP claims. */
  stamps: Record<string, Stamp>;
  quests: string[];
  progressKey: string;
  onStamp: (plantName: string, stamp: Stamp) => void;
  onQuest: (plantName: string) => void;
}
