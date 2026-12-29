import { expect, test } from "bun:test";
import { countOf } from "./count";

test("one of something isn't plural", () => {
  expect(countOf(1, "plant")).toBe("1 plant");
  expect([0, 2, 70].map((count) => countOf(count, "plant"))).toEqual(["0 plants", "2 plants", "70 plants"]);
});
