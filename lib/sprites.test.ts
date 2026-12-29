import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PLANT_FACTS } from "./plant-facts";
import { SPRITE_IDS, spriteIdFor } from "./sprites";

describe("sprite mapping", () => {
  test("every sprite id has a sheet on disk", () => {
    SPRITE_IDS.forEach((id) => expect(existsSync(join(import.meta.dir, "..", "public", "sprites", "sheets", `${id}.png`))).toBe(true));
  });

  test("plants with their own sheet use it, including through aliases", () => {
    expect(spriteIdFor("Tomato")).toBe("tomato");
    expect(spriteIdFor("Cherry Tomato")).toBe("tomato");
    expect(spriteIdFor("Bell Pepper")).toBe("bell-pepper");
    expect(spriteIdFor("Green Bean")).toBe("green-bean");
    expect(spriteIdFor("Leaf Lettuce")).toBe("lettuce");
    expect(spriteIdFor("Rosemary")).toBe("rosemary");
    expect(spriteIdFor("Black-eyed Susan")).toBe("black-eyed-susan");
    expect(spriteIdFor("Swiss Chard")).toBe("swiss-chard");
  });

  test("other plants borrow a look-alike or a category default", () => {
    expect(spriteIdFor("Leek")).toBe("onion");
    expect(spriteIdFor("Cantaloupe")).toBe("watermelon");
    expect(spriteIdFor("Oregano")).toBe("thyme");
    expect(spriteIdFor("Snapdragon")).toBe("zinnia");
    expect(spriteIdFor("Mystery Vine")).toBe("basil");
  });

  test("every plant-facts entry maps to a sprite", () => {
    PLANT_FACTS.forEach((fact) => expect(SPRITE_IDS).toContain(spriteIdFor(fact.name)));
  });

  // Peas stand taller than their bed, so in Night garden their tops are drawn on a dark panel.
  test("the pea plant is mostly leaves, not dark outline", () => {
    const pea = JSON.parse(readFileSync(join(import.meta.dir, "..", "public", "sprites", "plants", "pea.json"), "utf8"));
    for (const frame of ["mature", "sway"]) {
      const plant = pea.frames[frame].slice(0, -3).join("").replaceAll(".", "");
      const dark = plant.replace(/[^Kkz]/g, "");
      expect(dark.length / plant.length, frame).toBeLessThan(0.25);
    }
  });
});
