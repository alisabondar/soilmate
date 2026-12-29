/** Undo for the plants in a garden. Stamps, quests and the chat are never part of a step, so undoing keeps them. */
import type { GardenPlan, StoredPlannerResult } from "./types";

export type StepKind = "shuffle" | "swap" | "change";

type Planting = Pick<StoredPlannerResult, "plan" | "amounts">;

/** One change to the plants: what they were before it, and after. */
export interface GardenStep {
  kind: StepKind;
  before: Planting;
  after: Planting;
}

const samePlan = (one: GardenPlan | null | undefined, other: GardenPlan | null | undefined) =>
  one === other || JSON.stringify(one) === JSON.stringify(other);

const samePlanting = (one: Planting, other: Planting) => one.amounts === other.amounts && samePlan(one.plan, other.plan);

const planting = ({ plan, amounts }: StoredPlannerResult): Planting => ({ plan, amounts });

/** The steps with this change added, if it changed anything. */
export function addStep(steps: GardenStep[], kind: StepKind, from: StoredPlannerResult, to: StoredPlannerResult): GardenStep[] {
  return samePlanting(from, to) ? steps : [...steps, { kind, before: planting(from), after: planting(to) }];
}

/** The latest step, unless the plants have changed since, such as in another tab. */
export function undoableStep(steps: GardenStep[], result: StoredPlannerResult): GardenStep | undefined {
  const last = steps.at(-1);
  return last && samePlanting(last.after, result) ? last : undefined;
}

/** The garden as it was before this step. */
export function stepBack(result: StoredPlannerResult, step: GardenStep): StoredPlannerResult {
  return { ...result, ...step.before };
}
