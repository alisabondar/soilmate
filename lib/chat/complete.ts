/** Question shapes the chat answers well; {plant} becomes a plant from the plan. */
const TEMPLATES = [
  "When should I plant the {plant}?",
  "How far apart should I plant the {plant}?",
  "How many {plant} plants should I grow?",
  "How often should I water the {plant}?",
  "What can I plant after the {plant}?",
  "What grows well next to the {plant}?",
  "What can I grow here that needs less water?",
  "Which plant would do better in the shadier area?",
];

/**
 * The full text Tab should fill in for a half-typed chat question, or null when there's
 * nothing useful to add. What the user typed is kept as typed; only the rest is added.
 */
export function completeQuestion(draft: string, plantNames: string[]): string | null {
  if (draft.trim().length < 2) return null;
  const lower = draft.toLowerCase();
  const names = plantNames.map((name) => name.toLowerCase());

  // 1. A template the draft is the start of (first plant fills the blank).
  for (const template of TEMPLATES) {
    for (const name of names.length ? names : ["plants"]) {
      const candidate = template.replace("{plant}", name);
      const candidateLower = candidate.toLowerCase();
      if (candidateLower.startsWith(lower) && candidateLower !== lower) {
        return draft + candidate.slice(draft.length);
      }
    }
  }

  // 2. A plant name the last word is the start of.
  const match = /([a-z]+(?: [a-z]+)?)$/i.exec(draft);
  if (match) {
    const tail = match[1].toLowerCase();
    for (const tailStart of [tail, tail.split(" ").pop() ?? tail]) {
      const name = names.find((item) => item.startsWith(tailStart) && item !== tailStart);
      if (name && tailStart.length >= 2) return draft + name.slice(tailStart.length);
    }
  }
  return null;
}
