import type { ExperienceLevel } from "./types";

/** The planner's three experience levels, in the order they're offered. */
export const EXPERIENCE_OPTIONS: { value: ExperienceLevel; label: string; detail: string }[] = [
  { value: "first", label: "First garden", detail: "Easy plants, small amounts" },
  { value: "some", label: "I've grown a few things", detail: "More variety, still manageable" },
  { value: "big", label: "Going big this year", detail: "More kinds, beds planted full" },
];
