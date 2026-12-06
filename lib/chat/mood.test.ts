import { describe, expect, it } from "bun:test";
import { moodForMessage } from "./mood";

describe("moodForMessage", () => {
  it("greets with AI answers", () => expect(moodForMessage({ source: "ai" })).toBe("hello"));
  it("winks at answers from the plan", () => expect(moodForMessage({ source: "plan" })).toBe("wink"));
  it("is sad on notices", () => expect(moodForMessage({ source: "notice" })).toBe("sad"));
  it("keeps a mood the message already carries", () => expect(moodForMessage({ source: "notice", mood: "sleepy" })).toBe("sleepy"));
});
