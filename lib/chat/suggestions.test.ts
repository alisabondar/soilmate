import { expect, test } from "bun:test";
import fixture from "../../e2e/fixtures/plan.json";
import { swapPlant } from "../garden-plan";
import type { GardenPlan, SwapSuggestion } from "../types";
import { suggestionState } from "./suggestions";

const plan = fixture.plan as unknown as GardenPlan;
const tomatoToKale: SwapSuggestion = { plantId: "plant-1", bedId: "bed-1", from: "Tomato", replacement: "Kale", reason: "" };
const basilToKale: SwapSuggestion = { plantId: "plant-3", bedId: "bed-1", from: "Basil", replacement: "Kale", reason: "" };

test("a suggestion is open until it's used, and again once that's undone", () => {
  expect(suggestionState(plan, tomatoToKale)).toBe("open");
  const used = { ...tomatoToKale, applied: true };
  expect(suggestionState(swapPlant(plan, "plant-1", "Kale"), used)).toBe("used");
  expect(suggestionState(plan, used)).toBe("open");
});

test("a suggestion that can't be followed any more is stale", () => {
  // Kale went to the tomato's place, so there's none left for the basil's.
  expect(suggestionState(swapPlant(plan, "plant-1", "Kale"), basilToKale)).toBe("stale");
  // The tomato is gone.
  expect(suggestionState(swapPlant(plan, "plant-1", "Pea"), tomatoToKale)).toBe("stale");
});
