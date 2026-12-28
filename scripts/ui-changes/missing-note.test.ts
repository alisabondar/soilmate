import { expect, test } from "bun:test";
import { missingNote } from "./missing-note";

const base = { version: "1.0.0", lastTag: "@soilmate/ui@1.0.0", changed: ["packages/ui/src/chip/Chip.tsx"], notes: [] as string[] };

test("a changed component needs a note", () => {
  expect(missingNote(base)).toEqual(["packages/ui/src/chip/Chip.tsx"]);
});

test("a waiting note covers it", () => {
  expect(missingNote({ ...base, notes: [".changeset/calm-owls.md"] })).toEqual([]);
});

test("the folder's own README isn't a note", () => {
  expect(missingNote({ ...base, notes: [".changeset/README.md"] })).toHaveLength(1);
});

test("a new version that isn't tagged yet has its notes in the changelog", () => {
  expect(missingNote({ ...base, version: "1.1.0" })).toEqual([]);
});

test("nothing is needed before the first tag", () => {
  expect(missingNote({ ...base, lastTag: null })).toEqual([]);
});

test("a changed dependency needs a note", () => {
  expect(missingNote({ ...base, changed: ["packages/ui/package.json"] })).toEqual(["packages/ui/package.json"]);
});

test("of the token files, only the tokens themselves need one", () => {
  const changed = ["tokens.css", "token-jobs.ts", "Tokens.module.css", "read-tokens.ts"].map((name) => `packages/ui/src/tokens/${name}`);
  expect(missingNote({ ...base, changed })).toEqual(["packages/ui/src/tokens/tokens.css"]);
});

test("stories, docs pages and tests don't need one", () => {
  const changed = [
    "packages/ui/src/chip/Chip.stories.tsx", "packages/ui/src/chip/Chip.mdx", "packages/ui/src/tokens/tokens.test.ts",
    "packages/ui/src/button/Button.typecheck.tsx", "packages/ui/tests/docs.ui.ts", "app/page.tsx",
  ];
  expect(missingNote({ ...base, changed })).toEqual([]);
});
