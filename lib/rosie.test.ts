import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { COL, ROSIE_MOODS, rosie, rosieSvg, rosie16Svg } from "./rosie";

describe("rosie", () => {
  it("draws all fourteen moods on a 32x32 grid", () => {
    expect(ROSIE_MOODS.length).toBe(14);
    for (const m of ROSIE_MOODS) { const g = rosie(32, m); expect(g.length).toBe(32); expect(g.every((r) => r.length === 32)).toBe(true); }
  });
  it("mirrors the face of symmetric moods pixel for pixel", () => {
    // Only the face is symmetric: the body's light comes from the top left on purpose.
    const FACE = new Set([COL.eye, COL.shine, COL.mouth, COL.cheek, COL.tongue, COL.heart, COL.star]);
    const faceAt = (g: (string | null)[][], x: number, y: number) => (g[y][x] && FACE.has(g[y][x]!) ? (g[y][x] === COL.shine ? COL.eye : g[y][x]) : null);
    // "excited" is left out: its sparkles share the star color and sit on one side by design.
    for (const m of ["hello", "happy", "love", "surprised"] as const) {
      const g = rosie(32, m);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) expect(faceAt(g, x, y)).toBe(faceAt(g, 31 - x, y));
    }
  });
  it("shipped sprites match the generator", () => {
    for (const m of ROSIE_MOODS) expect(readFileSync(`public/rosie/${m}.svg`, "utf8")).toBe(rosieSvg(rosie(32, m), `Rosie (${m})`));
    expect(readFileSync("app/icon.svg", "utf8")).toBe(rosie16Svg());
  });
});
