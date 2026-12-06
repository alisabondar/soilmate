import type { RosieMood } from "../rosie";

const MOOD_BY_SOURCE = { plan: "wink", ai: "hello", notice: "sad" } as const satisfies Record<string, RosieMood>;

/** Rosie's face beside a chat answer: a mood set on the message wins, otherwise its source decides. */
export function moodForMessage(m: { source: "plan" | "ai" | "notice"; mood?: RosieMood }): RosieMood {
  return m.mood ?? MOOD_BY_SOURCE[m.source];
}
