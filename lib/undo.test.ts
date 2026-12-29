import { expect, test } from "bun:test";
import plan from "../e2e/fixtures/plan.json";
import { shufflePlan, swapPlant } from "./garden-plan";
import { toggleStamp } from "./garden-progress";
import type { GardenPlan, StoredPlannerResult } from "./types";
import { addStep, stepBack, undoableStep, type GardenStep } from "./undo";

const garden = plan as unknown as StoredPlannerResult;
const names = (result: StoredPlannerResult) => result.plan!.layout.plants.map((plant) => plant.name);
const change = (result: StoredPlannerResult, edit: (current: GardenPlan) => GardenPlan) => ({ ...result, plan: edit(result.plan!) });
const swapTomato = (result: StoredPlannerResult) => change(result, (current) => swapPlant(current, "plant-1", "Pea"));

/** What saving and opening again does to a garden. */
const reopened = (result: StoredPlannerResult): StoredPlannerResult => JSON.parse(JSON.stringify(result));

test("undoing takes back one change at a time, latest first", () => {
  const swapped = swapTomato(garden);
  const shuffled = change(swapped, (current) => shufflePlan(current, { random: () => 0.3 }));
  const steps = addStep(addStep([], "swap", garden, swapped), "shuffle", swapped, shuffled);

  const last = undoableStep(steps, shuffled)!;
  expect(last.kind).toBe("shuffle");
  const once = stepBack(shuffled, last);
  expect(once.plan).toEqual(swapped.plan!);

  const first = undoableStep(steps.slice(0, -1), once)!;
  expect(first.kind).toBe("swap");
  expect(stepBack(once, first).plan).toEqual(garden.plan!);
});

test("stamps, quests and chat since then stay", () => {
  const swapped = swapTomato(garden);
  const [step] = addStep([], "swap", garden, swapped);
  const since = { ...toggleStamp(swapped, "Basil", "planted"), quests: ["basil"], chat: [{ id: "1", role: "user" as const, text: "Hi" }] };
  expect(undoableStep([step], since)).toBe(step);
  const back = stepBack(since, step);
  expect(names(back)).toEqual(names(garden));
  expect(back.stamps).toEqual({ basil: "planted" });
  expect(back.quests).toEqual(["basil"]);
  expect(back.chat).toHaveLength(1);
});

test("the amounts go back with the plants", () => {
  const more: StoredPlannerResult = { ...garden, amounts: "ambitious" };
  const [step] = addStep([], "change", garden, more);
  expect(stepBack(more, step).amounts).toBe("starter");
});

test("a change that changed nothing isn't a step", () => {
  const steps: GardenStep[] = [];
  expect(addStep(steps, "swap", garden, change(garden, (current) => swapPlant(current, "no-such-plant", "Pea")))).toBe(steps);
  expect(addStep(steps, "change", garden, reopened(garden))).toBe(steps);
});

test("a garden another tab has changed since can't be undone from here", () => {
  const swapped = swapTomato(garden);
  const steps = addStep([], "swap", garden, swapped);
  expect(undoableStep(steps, reopened(swapped))).toBe(steps[0]);
  expect(undoableStep(steps, change(swapped, (current) => swapPlant(current, "plant-3", "Kale")))).toBeUndefined();
  expect(undoableStep([], garden)).toBeUndefined();
});
