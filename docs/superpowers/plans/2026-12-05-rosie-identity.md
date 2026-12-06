# Rosie Identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Rosie the radish SoilMate's logo, favicon and garden helper, with fourteen expressions wired to real moments in the app.

**Architecture:** A pure generator (`lib/rosie.ts`, ported from the approved reference) draws every mood on a pixel grid; a script exports them once to static SVGs in `public/rosie/` plus the favicon and Apple icon; a tiny `<Rosie>` component shows one as a crisp `<img>`. Each screen picks a mood from its existing state; a pure `moodForMessage` decides the chat avatar.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Bun (`bun test`), Playwright e2e (`e2e/garden.e2e.ts`), plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-05-rosie-identity-design.md` (drawing reference: `docs/superpowers/specs/2026-12-05-rosie-gen.reference.mjs`)

## Global Constraints

- Moods, exactly: `hello, thinking, happy, excited, proud, love, wink, worried, oops, sad, sleepy, surprised, relieved, curious`.
- Rosie renders only at 32, 64 or 96 CSS px (integer multiples of the 32-pixel grid) with `image-rendering: pixelated`. The favicon is the 16-pixel Rosie (rows below), never the 32 scaled down.
- Every Rosie except the header logo is decorative: `alt=""` and `aria-hidden="true"`. The header links keep their `aria-label="SoilMate home"`.
- Copy, exactly: chat label "Rosie"; planner note "A few answers need a look."; frost note "Frost is in the forecast. Cover tender plants tonight."
- No new dependencies. Playwright comes from the existing dev dependency.
- `bun run typecheck`, `bun run lint`, `bun test`, `bun run build` and `bun run test:e2e` pass at the end.

16-pixel Rosie for the favicon (palette: `g #4c9a3a`, `l #7cc24a`, `G #2f6b2f`, `Q #9c2f4c`, `M #d9506e`, `o #f08aa0`, `q #ffd0da`, `W #fffaf0`, `K #2b1d14`, `p #ff9a8a`, `i #f6efe6`):

```
...gg..gg..gg...   ..gllg.gg.gllg..   ..glllgllglllg..   ...gllgllgllg...
....gggGGggg....   .......GG.......   .....QQQQQQ.....   ...QQooMMMMQQ...
..QMoqMMMMMMMQ..   ..QMMWKMMWKMMQ..   .QMMMKKMMKKMMMQ.   .QMMpMMQQMMpMMQ.
..QMMMMMMMMMMQ..   ...QQMMMMMMQQ...   .....QQiiQQ.....   .......ii.......
```
(rows 0–15, read left to right, top to bottom)

## Review Focus

1. Someone edits a pixel in the generator but forgets to re-export: the shipped SVGs must not silently drift (Task 1 test compares every file to the generator's output).
2. A Rosie at a non-integer size looks blurry or uneven (Task 2: `size` only accepts 32 | 64 | 96; the phone header rule scales 64 → 32, never anything else).
3. A screen reader user hears twenty "image" announcements (Task 2 test: decorative Rosies carry `alt=""` and `aria-hidden`).
4. Restoring a backup throws in the toast listener today (Task 6 fixes it; the e2e restore test fails on any page error).
5. A printed plan wastes ink on mascots (Task 4: Rosies inside the album get `no-print`; the header logo already prints as text today and may print).

---

### Task 1: The generator and exported sprites

**Files:**
- Create: `lib/rosie.ts`, `lib/rosie.test.ts`, `scripts/sprites/export-rosie.ts`
- Create (generated): `public/rosie/<mood>.svg` ×14, replace `app/icon.svg`, create `app/apple-icon.png`

**Interfaces:**
- Produces: `export const COL` (the reference's color table); `export const ROSIE_MOODS: readonly [...14 moods] ; export type RosieMood = (typeof ROSIE_MOODS)[number]; export function rosie(size: 24 | 32, mood: RosieMood): (string | null)[][]; export function rosieSvg(grid: (string | null)[][], title?: string): string; export const ROSIE_16: readonly string[]` (the rows above) and `export function rosie16Svg(): string`.

- [ ] **Step 1: Write the failing tests** in `lib/rosie.test.ts`:

```ts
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
```

- [ ] **Step 2: Run and see them fail:** `bun test lib/rosie.test.ts` → FAIL (module missing).
- [ ] **Step 3: Port the reference** `docs/superpowers/specs/2026-12-05-rosie-gen.reference.mjs` to `lib/rosie.ts` with types, same shapes and colors; `rosieSvg` adds `xmlns`, `shape-rendering="crispEdges"` and the `<title>`; add `ROSIE_16` and `rosie16Svg()`.
- [ ] **Step 4: Write `scripts/sprites/export-rosie.ts`** (run with `bun scripts/sprites/export-rosie.ts`): writes the 14 SVGs, `app/icon.svg`, and `app/apple-icon.png` (180×180: cream `#f3ead2` square, Rosie hello at 160 px centred, rendered with `playwright-core`'s Chromium, `omitBackground: false`).
- [ ] **Step 5: Run the export, then the tests** → PASS. Open three SVGs and the PNG to confirm they match the approved sheet.
- [ ] **Step 6: Commit:** `git add lib/rosie.ts lib/rosie.test.ts scripts/sprites/export-rosie.ts public/rosie app/icon.svg app/apple-icon.png && git commit -m "Rosie: generator and exported sprites"`

### Task 2: `<Rosie>` and the header logo

**Files:**
- Create: `app/components/Rosie.tsx`
- Modify: `app/components/pixel.css` (add `.rosie` rules), the five `.logo` links: `app/page.tsx:69`, `app/planner/page.tsx:190` and `:425`, `app/planner/result/page.tsx:116` and `:480`; `app/theme.css:63` (logo becomes inline-flex with a gap)
- Test: `e2e/garden.e2e.ts` (extend)

**Interfaces:**
- Consumes: `RosieMood` (Task 1).
- Produces: `export function Rosie(props: { mood?: RosieMood; size?: 32 | 64 | 96; className?: string; label?: string }): JSX.Element` → `<img src="/rosie/{mood}.svg" width height alt={label ?? ""} aria-hidden={label ? undefined : true} draggable={false} className="rosie …">`. Default mood `hello`, size 32.

- [ ] **Step 1: Failing e2e:** on `/`, `page.locator('a.logo img.rosie')` has `src` `/rosie/hello.svg`, `alt` `""`; on a 375-px-wide viewport its rendered width is 32, on desktop 64.
- [ ] **Step 2: Run** `bun run test:e2e -g "logo"` → FAIL.
- [ ] **Step 3: Implement** `Rosie.tsx` (plain `<img>`; add an eslint-disable comment for `@next/next/no-img-element` with the reason: pixel art must not be resampled by next/image) and `.rosie { image-rendering: pixelated; image-rendering: crisp-edges; flex: none; }` plus `@media (max-width: 480px) { .logo .rosie { width: 32px; height: 32px; } }`. Put `<Rosie size={64} />` before the text in all five logo links.
- [ ] **Step 4: Run** the e2e → PASS; `bun run lint` clean.
- [ ] **Step 5: Commit:** `git commit -am "Rosie in the header logo"` (add the new files).

### Task 3: Rosie in the garden chat

**Files:**
- Create: `lib/chat/mood.ts`, `lib/chat/mood.test.ts`
- Modify: `app/components/GardenChat.tsx` (message type gets `mood?: RosieMood`; label line 145; pending line 187; empty state 166-182; notice creation 84-109)

**Interfaces:**
- Produces: `export function moodForMessage(m: { source: "plan" | "ai" | "notice"; mood?: RosieMood }): RosieMood` → `m.mood ?? { plan: "wink", ai: "hello", notice: "sad" }[m.source]`.

- [ ] **Step 1: Failing unit tests:** `moodForMessage({source:"ai"})` → `"hello"`; `{source:"plan"}` → `"wink"`; `{source:"notice"}` → `"sad"`; `{source:"notice", mood:"sleepy"}` → `"sleepy"`.
- [ ] **Step 2: Run** `bun test lib/chat/mood.test.ts` → FAIL; implement; → PASS.
- [ ] **Step 3: Wire it:** each assistant message shows `<Rosie mood={moodForMessage(m)} />` beside it; the "ai" label text becomes "Rosie"; the pending line shows `<Rosie mood="thinking" />` before "Thinking…"; the empty state's speech-bubble icon becomes `<Rosie mood="hello" size={64} />`; when the reply is HTTP 404 (helper turned off) the notice gets `mood: "sleepy"`.
- [ ] **Step 4: Check by hand** with `SOILMATE_CHAT=off bun run dev`: ask a question → sleepy notice. Then typecheck and lint.
- [ ] **Step 5: Commit:** `git commit -m "Rosie is the garden helper"` (with the new files).

### Task 4: Rosie on the result page and album

**Files:**
- Modify: `app/planner/result/page.tsx` (generating title 124-127 → thinking 64; AI error 536-539 → sad replaces the `Sparkles` icon; empty state 589-595 → surprised 64; Tips heading 175-197 → wink); `app/components/looks/Album.tsx` (headline 221 → happy 64; after the turf chips 228-237, when `climate?.forecast?.frostWarning`, a `p.album-frost` with worried + the frost copy; "No planting windows yet." 358 → sleepy); `app/components/GardenDiorama.tsx` (446 "Too late…" → worried; seeds-saved line in 414-452 → love); `app/components/CropRotation.tsx:118` "Nice rotation!" → love
- Test: `e2e/garden.e2e.ts` (extend)

- [ ] **Step 1: Failing e2e:** after the existing flow reaches a plan, `#album-headline img.rosie` has `src` `/rosie/happy.svg`; visiting `/planner/result` with no inputs shows `img[src="/rosie/surprised.svg"]`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** the placements above at size 32 unless stated; every Rosie inside the album also gets `className="no-print"`.
- [ ] **Step 4: Run** e2e → PASS. Check the frost note by hand by forcing `frostWarning: true` in a saved result (or a unit-level render if the album has one), then remove the force.
- [ ] **Step 5: Commit:** `git commit -am "Rosie's moods on the result page and album"`

### Task 5: Rosie in the planner

**Files:**
- Modify: `app/planner/page.tsx` (title 440-443 → curious 64; under the step label at 460, when `Object.keys(errors).length > 0`, a `p.planner-oops` with oops + "A few answers need a look.")
- Test: `e2e/garden.e2e.ts` (extend)

- [ ] **Step 1: Failing e2e:** on `/planner`, pressing Next with the ZIP empty shows `p.planner-oops` with the exact copy and `img[src="/rosie/oops.svg"]`; fixing the field hides it.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit:** `git commit -am "Rosie in the planner"`

### Task 5b: Albums: the empty shelf and the first-save note

**Files:**
- Modify: `lib/saved-albums.ts` (add `hasAlbum`), `lib/saved-albums.test.ts` (or create it if absent); `app/components/albums/store.ts` (`saveAlbum` returns the outcome); `app/components/albums/AlbumShelf.tsx` (optional empty state); `app/page.tsx:138` (`<AlbumShelf showEmpty />`); `app/planner/result/page.tsx` (~457-461 effect keeps the outcome; note rendered beside the other result notes ~549)
- Test: `e2e/garden.e2e.ts` (extend)

**Interfaces:**
- Produces: `export function hasAlbum(albums: readonly SavedAlbum[], result: StoredPlannerResult): boolean` (true when `albumId(result)` is already saved); `saveAlbum(result): "created" | "updated" | null` (null when there is no plan); `AlbumShelf` prop `showEmpty?: boolean` (default false).

- [ ] **Step 1: Failing unit test:** `hasAlbum([], r)` → false; `hasAlbum(upsertAlbum([], r), r)` → true (use an existing fixture result with a plan from the current tests).
- [ ] **Step 2: Failing e2e:** a fresh context on `/` shows `section.album-shelf-empty` with `img[src="/rosie/curious.svg"]` and the exact copy "No albums yet. Every garden you plan is saved here on this device."; after the flow reaches a plan, the result page shows `p.album-saved` with `img[src="/rosie/love.svg"]` and "Saved to your albums on this device."; reloading the result page does not show it again.
- [ ] **Step 3: Run both** → FAIL. **Step 4: Implement:** `saveAlbum` checks `hasAlbum` before upserting; the result page sets `savedNote` only when the outcome is "created"; the empty shelf renders only when `showEmpty` and there are no albums; both get `no-print`.
- [ ] **Step 5: Run** unit and e2e → PASS.
- [ ] **Step 6: Commit:** `git commit -am "Rosie: empty album shelf and first-save note"` (with any new files).

### Task 6: Toasts, backups, and the restore bug

**Files:**
- Modify: `app/components/progress/ProgressToasts.tsx` (42-46: xp → happy, level → excited, badge → proud; and make the listener ignore events without `detail`); `app/components/albums/BackupBar.tsx` (64: dispatch a `CustomEvent(PROGRESS_EVENT, { detail: … })` with the shape the listener expects, or none at all if no XP changed; 89-91: ok → relieved, error → sad)
- Test: `e2e/garden.e2e.ts` (extend the existing "old backup restores" test)

- [ ] **Step 1: Failing e2e:** in the restore test, collect `page.on("pageerror")` and assert none; assert `p.backup-bar-status.ok img[src="/rosie/relieved.svg"]`.
- [ ] **Step 2: Run** → FAIL (the listener throws today). **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit:** `git commit -am "Rosie in toasts and backups; fix restore event"`

### Task 7: New link-preview image

**Files:**
- Create: `scripts/capture-og.mjs`
- Modify: `app/opengraph-image.jpg` (1200×630), `app/opengraph-image.alt.txt` if the wording no longer fits

- [ ] **Step 1:** Write the script: `playwright-core` Chromium, viewport 1200×630, `deviceScaleFactor: 1`, opens the URL given as argument (default `http://localhost:3000/`), waits for `a.logo img.rosie` to load, saves a JPEG (quality 90) to `app/opengraph-image.jpg`.
- [ ] **Step 2:** `bun run build && bun run start` in one terminal, `node scripts/capture-og.mjs` in another; stop the server.
- [ ] **Step 3: Visual check:** the image shows "SoilMate" with Rosie in the header and the home hero, no cookie banners or dev overlays.
- [ ] **Step 4: Commit:** `git add scripts/capture-og.mjs app/opengraph-image.* && git commit -m "Link preview with Rosie"`

### Task 8: Full check

- [ ] `bun run typecheck && bun run lint && bun test && bun run build && bun run test:e2e` → all pass.
- [ ] Walk the app once in a browser (home, planner with an error, result, chat, a toast, backup restore) and compare each Rosie with the approved sheet.
- [ ] Mark the spec "Implemented (date)" and commit it with this plan and the reference file.
