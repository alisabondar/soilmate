# Night garden (1.1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dark theme for the whole app, and a Day / Night / Match my device switch on every page.

**Architecture:** The theme is one more block of values in `tokens.css`, under `[data-theme="night"]` and inside `@media screen`, so paper always gets Day. A small inline script sets `data-theme` on `<html>` before first paint. The switch is the library's `SegmentedControl` in the slots the top bar and footer already have.

**Tech Stack:** CSS custom properties, React 19 (`useSyncExternalStore`), Next.js 15.5, Playwright, Storybook 11.1, Changesets.

**Spec:** `docs/superpowers/specs/2026-12-21-v3-design-system-design.md` (Night garden, phase 6). First draft of the colors: `docs/mockups/night-draft.css`. The switch's look: `docs/mockups/v3-design-system.html`.

## Global Constraints

- **Pass condition:** the theme and switch change no existing component file and no page's styles. A gap is fixed first, in its own commit, and recorded in the changelog.
- The default is Day. Nobody's app changes unasked.
- Trading cards, seed packets, feature cards and the garden's label chips stay light.
- The choice is saved on this device and applied before first paint. Printing always uses Day.
- On phones the switch is in the footer, elsewhere in the top bar.
- Raw colors live only in the palette block of `tokens.css`.
- Work on `main`. Ask Alisa before anything is pushed.

## Review Focus

1. Someone who picked Night opens or reloads a page: no light flash, and no hydration error in the console.
2. Storage is blocked: the switch still works for this visit.
3. "Match my device" while the device turns dark, or another tab changes the choice: the open page follows.
4. The browser's back button restores a page from memory after the choice changed: it catches up.
5. Someone at night prints their plan: the same paper as in Day.

## What the draft can't do through tokens alone

- **Icon-only options.** The approved switch shows only a sun, a moon and a screen, and `SegmentedControl` always shows its labels.
- **The month slider** takes `--sm-garden`, which also sits behind light text. No green is both dark enough for that and bright enough to see on dark paper.

Task 1 fixes both.

---

### Task 1: Close the two gaps

**Files:**
- Modify: `packages/ui/src/segmented-control/{SegmentedControl.tsx,SegmentedControl.module.css,SegmentedControl.stories.tsx,SegmentedControl.mdx}`
- Modify: `packages/ui/src/tokens/{tokens.css,token-jobs.ts,tokens.test.ts}`, `app/components/garden.css:54`
- Create: `.changeset/icon-only-segments.md`
- Test: `packages/ui/tests/behavior.ui.ts`, `packages/ui/src/tokens/tokens.test.ts`

**Interfaces:**
- Produces: `SegmentedControlProps.iconOnly?: boolean`; the token `--sm-slider`, `var(--sm-leaf-700)` in Day.

- [ ] **Step 1: Failing tests.** In the browser, story `segmentedcontrol--icon-only`: `getByRole("radio", { name: "Night" })` has no visible text, its `title` is "Night", and clicking it checks it. In `tokens.test.ts`, "the month slider has a color of its own": `app/components/garden.css` has `accent-color: var(--sm-slider)`, and `--sm-slider` on `--sm-paper` is at least 3:1.
- [ ] **Step 2:** `bun run test:ui -g "icon-only"` and `bun test packages/ui/src/tokens`. Expected: both fail, for the missing story and token.
- [ ] **Step 3: Implement.** With `iconOnly`, each label is in a visually hidden `<span>` and an option's `title` falls back to its label. Replace the `Three` story with `IconOnly` (Day, Night, Match my device). Say in the MDX when to use it: icons people already know.
- [ ] **Step 4:** Same commands. Expected: pass. `bun run test:visual` with no picture changed.
- [ ] **Step 5: Commit** `feat(ui): icon-only segments, and a color of its own for sliders`.

### Task 2: The night theme

**Files:**
- Modify: `packages/ui/src/tokens/{tokens.css,read-tokens.ts,tokens.test.ts}`
- Modify: `packages/ui/.storybook/preview.tsx`, `packages/ui/tests/{open-story.ts,stories.ui.ts,behavior.ui.ts}`

**Interfaces:**
- Produces: `[data-theme="night"]`; `readTokens(css: string, theme?: "night")`, Day's values with the theme's on top; Storybook global `theme: "day" | "night"`, set on `<html>`; `openStory(page, id, theme?)`.

- [ ] **Step 1: Failing unit tests.** Every contrast pair runs for both themes: text 4.5, focus rings 3. New pairs in both: `--sm-on-action` on `--sm-garden` and on `--sm-info` 4.5; `--sm-slider` on `--sm-paper` 3; `--sm-line` on `--sm-page`, `--sm-paper` and `--sm-field` 3. `--sm-garden` and `--sm-info` as text on paper stay Day only, because they are only text on day surfaces. Night sets only names that Day sets too, and none in the palette. Night is inside `@media screen`. Day and day surfaces say `color-scheme: light`, night says `dark`.
- [ ] **Step 2:** `bun test packages/ui/src/tokens`. Expected: the night cases fail, because the theme is missing.
- [ ] **Step 3: Implement.** The draft's values as palette names (`--sm-night-*` for the dark greens, and new steps of leaf, red and blue). Shadows use `--sm-frame`. `--sm-slider` is the light leaf green.
- [ ] **Step 4: Stories at night.** The accessibility and focus-ring checks run on every story in both themes. A night story in print has the same black on white as in Day.
- [ ] **Step 5:** `bun test`, `bun run test:ui`. Expected: pass.
- [ ] **Step 6: Commit** `feat(ui): Night garden, a dark theme`.

### Task 3: Remember the choice

**Files:**
- Create: `lib/theme.ts`, `lib/theme.test.ts`

**Interfaces:**
- Produces: `THEME_KEY = "soilmate_theme"`; `type ThemeChoice = "day" | "night" | "device"`; `parseThemeChoice(saved: string | null): ThemeChoice` (anything unknown is `"day"`); `themeFor(choice: ThemeChoice, deviceIsDark: boolean): "day" | "night"`; `THEME_SCRIPT: string`.

- [ ] **Step 1: Failing tests.** `themeFor` for all six cases. `THEME_SCRIPT`, run against a fake `localStorage`, `matchMedia` and `document`, sets the same `data-theme` as `themeFor(parseThemeChoice(saved), dark)` for `null`, `"day"`, `"night"`, `"device"` and `"nonsense"`, light and dark. It doesn't throw when storage does. The choice isn't in a backup: it belongs to the device, not the garden.
- [ ] **Step 2–4:** fail, implement, `bun test lib/theme.test.ts` passes.
- [ ] **Step 5: Commit** together with Task 4.

### Task 4: The switch

**Files:**
- Create: `app/components/site/theme-store.ts`, `app/components/site/ThemeSwitch.tsx`, `e2e/theme.e2e.ts`
- Modify: `app/layout.tsx`, `app/components/site/SiteTopBar.tsx`, `app/components/site/SiteFooter.tsx`

**Interfaces:**
- Consumes: Task 1's `iconOnly`, Task 3's `lib/theme.ts`.
- Produces: `useThemeChoice(): ThemeChoice`, `chooseTheme(choice: ThemeChoice): void`, `<ThemeSwitch />`.

- [ ] **Step 1: Failing end-to-end tests**, one per line:
  - Day by default, even on a dark device.
  - Night is chosen, then kept after a reload and on the next page.
  - Night is on before the first paint: `data-theme` is already set when `<body>` is first seen, with no console error.
  - Match my device follows the device while the page is open.
  - Another tab's choice reaches this one.
  - With storage blocked, the switch works for this visit.
  - A page restored by the back button catches up (`pageshow`).
  - Phones have it in the footer and not in the top bar; wide screens the reverse.
  - A trading card has the same colors in both themes.
- [ ] **Step 2:** `bunx playwright test theme`. Expected: fail, no switch.
- [ ] **Step 3: Implement.** The script goes in `<head>`, with `suppressHydrationWarning` on `<html>`. The store keeps the choice in memory when it can't be saved.
- [ ] **Step 4:** the same command, then `bun run test:e2e`. Expected: pass.
- [ ] **Step 5: Commit** `feat: a Day, Night or Match my device switch`.

### Task 5: Prove it on every page

**Files:**
- Modify: `e2e/{helpers.ts,accessibility.visual.ts,pages.visual.ts,focus.e2e.ts}`
- Create: night reference images

- [ ] **Step 1: Day is unchanged.** Run the existing pictures with the switch hidden. Expected: no picture differs.
- [ ] **Step 2: Night checks.** Accessibility for every state at both sizes; focus rings on every page; both printed pages compared with **Day's own** pictures.
- [ ] **Step 3: Night pictures** at both sizes: home, planner-1, planner-two-beds, an open dropdown, loading, results, results-busy, albums.
- [ ] **Step 4: Look at every night picture.** Fix what's wrong in the tokens. Anything that needs a page's styles is a gap: its own commit, with a note.
- [ ] **Step 5:** a fresh reviewer critiques the rendered pages, two rounds at most.
- [ ] **Step 6: Commit** `test: Night garden on every page`.

### Task 6: Docs and 1.1.0

**Files:**
- Modify: `packages/ui/src/tokens/{Tokens.mdx,Tokens.stories.tsx}`, `packages/ui/docs/Introduction.mdx`, `README.md`, the design doc
- Create: `.changeset/night-garden.md`

- [ ] **Step 1:** Tokens page: how to turn the theme on, how to keep something light, and a `Night` story of every color. README: the theme and where the choice is kept.
- [ ] **Step 2:** `bun run ui:version`, date the heading. Expected: 1.1.0, with the gaps from Task 1 named.
- [ ] **Step 3: The pass condition.** `git diff --stat` from Task 1's commit to the end lists no file in `packages/ui/src/*/` other than `tokens/`, and no `.css` in `app/`.
- [ ] **Step 4:** every check in the README, then one fresh code review of the whole range.
- [ ] **Step 5: Commit** `release(ui): 1.1.0`, then ask Alisa before pushing. After the yes: CI draws the Linux pictures on `redraw-screenshots`, then `main`, the tag and the GitHub Release.
