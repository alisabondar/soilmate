import { describe, expect, test } from "bun:test";
import { completeQuestion } from "./complete";

const plants = ["Tomato", "Bush Bean", "Leaf Lettuce"];

describe("completeQuestion", () => {
  test("finishes a question template, filling in the first plant", () => {
    expect(completeQuestion("how far", plants)).toBe("how far apart should I plant the tomato?");
  });

  test("keeps what was typed and completes a partly typed plant name", () => {
    expect(completeQuestion("When should I plant the bu", plants)).toBe("When should I plant the bush bean?");
  });

  test("completes a plant name at the end of any question", () => {
    expect(completeQuestion("is it too late for leaf", plants)).toBe("is it too late for leaf lettuce");
  });

  test("offers nothing for very short, finished, or unknown text", () => {
    expect(completeQuestion("w", plants)).toBeNull();
    expect(completeQuestion("When should I plant the tomato?", plants)).toBeNull();
    expect(completeQuestion("zzz", plants)).toBeNull();
  });
});
