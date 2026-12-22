# V3 Safety Net and Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put SoilMate under CI and screenshot tests, then lay the base of the `@soilmate/ui` library (package, CSS layers, color and scale tokens, focus ring, style lint) with no visual change to the Day theme except the focus ring.

**Architecture:** Two rounds of commits on `main`, pushed once each round's checks pass (Alisa's choice, 2026-12-22; every push goes live on soilmate.dev). The first adds tests only and records today's look. The second puts all existing CSS in a `legacy` cascade layer, adds a token file in `packages/ui`, and makes the old color variables point at the tokens. A report script counts style debt and stops it from growing.

**Tech Stack:** Next.js 15.5, React 19, strict TypeScript, Bun 1.4.4 workspaces, Playwright 1.64, GitHub Actions, stylelint 18 with stylelint-declaration-strict-value 1.13.

**Spec:** `docs/superpowers/specs/2026-12-21-v3-design-system-design.md`

## Scope

This plan covers spec phases 1 and 2. Each later phase gets its own plan when it starts, because each depends on something that doesn't exist yet:

| Later plan | Needs first |
|---|---|
| Phase 3, components (also adds Changesets, axe checks, Storybook) | Token names (Task 5) and Alisa's `Button` option names |
| Phase 4, migration | The finished components |
| Phase 5, docs and 1.0 | The migrated app |
| Phase 6, Night garden and 1.1 | 1.0 |

## Global Constraints

- Next.js 15.5, React 19, strict TypeScript, Bun, plain CSS. No Tailwind and no CSS-in-JS.
- Jersey 15 stays the only typeface.
- The app stays at the repo root. `packages/ui` is private and is never published to npm.
- `packages/ui` must not import from `app/` or `lib/`, and must not know about plants, plans or Rosie.
- What isn't marked for change stays as it was. In this plan the only allowed visual change is the focus ring. When a target number and today's look conflict, the look wins.
- `bun run test`, `lint`, `typecheck`, `build` and `test:e2e` keep passing. A selector may be updated when markup changes; an assertion may not be weakened.
- No changes to planning logic, stored data formats or API routes. No new AI calls and no paid services.
- `scripts/record-demo-linkedin.mjs` is Alisa's untracked file. Never add, edit or delete it. Stage files by path, never with `git add -A`.
- Commit to `main`. Push only when every check for that round passes, because a push goes live.

## Review Focus

1. A visitor goes from the home page to the planner by clicking, so stylesheets load in a different order than on a direct visit: the planner should look the same both ways (Task 2, `planner-1-from-home`).
2. Someone prints their plan. Layers reverse `!important`, which the print rules rely on: the printed page must not change (Task 2, `results-print`).
3. A dropdown opens outside the page wrapper, where page-scoped styles don't reach: it must keep its look and a visible highlight (Task 2, `planner-select-open`; Task 7).
4. A keyboard user tabs across cream paper, green cloth and the brown Layout view: the ring must be visible on each (Task 7).
5. One stylesheet is added later without a layer. It would silently beat every component: a test must fail (Task 4).

## File Structure

| File | Responsibility |
|---|---|
| `.github/workflows/ci.yml` | All checks on every push to `main` and every pull request |
| `e2e/helpers.ts` | Planner steps shared by end-to-end and screenshot tests |
| `e2e/fixtures/plan.json` | One saved plan, so screenshots don't depend on the date |
| `e2e/pages.visual.ts`, `e2e/visual.css` | Screenshot tests, and styles that hide pop-ups while they run |
| `playwright.visual.config.mjs` | Screenshot settings, separate from end-to-end |
| `packages/ui/package.json` | The library's name, version and exports |
| `packages/ui/src/tokens/tokens.css` | The only place raw values live |
| `packages/ui/src/tokens/read-tokens.ts` | Reads tokens and computes contrast, for tests |
| `app/layers.css` | The order of the CSS layers |
| `stylelint.config.mjs` | Bans raw values |
| `scripts/ui-report/measure.ts`, `scripts/ui-report/index.ts` | Style debt numbers, and the check that they only fall |
| `ui-budget.json` | Allowed lint violations per old file |

---

## Round 1: safety net

### Task 1: CI for the existing checks

**Files:**
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Produces: a workflow named `CI` with jobs `checks` and `e2e`. Task 3 adds `visual`; Task 8 adds a report step to `checks`.

- [ ] **Step 1: Commit the approved documents.** Commit the spec, this plan and `docs/mockups/v3-design-system.html` by path, with the message `docs: V3 design, plan and mockups`.

- [ ] **Step 2: Write the workflow.**
  - Triggers: `pull_request`, and `push` to `main`. Top-level `permissions: contents: read`.
  - Runner `ubuntu-24.04` on every job (pinned, so fonts don't shift under the screenshots). Actions: `actions/checkout@v7`, `oven-sh/setup-bun@v2` with `bun-version: 1.4.4`, `actions/upload-artifact@v7`.
  - `checks`: `bun install --frozen-lockfile`, then `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build`.
  - `e2e`: install, `bunx playwright install --with-deps chromium`, `bun run test:e2e`; upload `playwright-report/` and `test-results/` on failure.

- [ ] **Step 3: Run the same commands locally.** Expected: all pass; `bun run test` reports 178 pass, 0 fail.

- [ ] **Step 4: Commit** `.github/workflows/ci.yml` as `ci: run lint, types, tests, build and e2e on every PR`.

- [ ] **Step 5: Push.** Nothing in the app changes. Expected: `checks` and `e2e` are green.

### Task 2: Screenshot tests

**Files:**
- Create: `e2e/helpers.ts`, `e2e/fixtures/plan.json`, `e2e/pages.visual.ts`, `e2e/visual.css`, `playwright.visual.config.mjs`
- Modify: `e2e/garden.e2e.ts` (import the moved helpers), `package.json` (scripts), `.gitignore`

**Interfaces:**
- Produces, in `e2e/helpers.ts`:
  - `choose(page: Page, triggerName: string, optionName: string): Promise<void>` and `planGarden(page: Page, experience?: string): Promise<void>`, moved unchanged from `garden.e2e.ts`
  - `openPlannerStep(page: Page, step: 1 | 2 | 3): Promise<void>`, using the same answers as `planGarden`
  - `seedPlan(page: Page): Promise<void>`: before any page script runs, writes the fixture to `sessionStorage["soilmate_planner_result"]` and a one-item list to `localStorage["soilmate_albums"]`
- Produces scripts `build:visual`, `start:visual`, `test:visual`.

- [ ] **Step 1: Move the helpers** and run `bun run test:e2e`. Expected: 20 pass, as before.

- [ ] **Step 2: Create the fixture.** With `bun run dev:e2e` running, plan two raised beds (8×4 full sun, 6×3 part sun) in ZIP 80205, "First garden", with vegetables, herbs and flowers. Save the resulting `soilmate_planner_result` value as `plan.json`, then set by hand:
  - `generatedAt` and `aiGeneratedAt`: `"2026-06-15T12:00:00.000Z"`
  - `climate`: `{ "hardinessZone": "5b", "temperatureRange": "-15 to -10", "frost": { "lastSpringFrost": "05-04", "firstFallFrost": "10-07", "growingSeasonDays": 156, "yearsAnalyzed": 10 }, "forecast": null }`

  The album entry in `seedPlan` uses `id` and `savedAt` equal to that date, and `albumTitle(result)` from `lib/saved-albums.ts` for `title`.

- [ ] **Step 3: Write the config and scripts.**
  - Test a production build, because the dev server draws its own badge on the page. `build:visual`: `NEXT_DIST_DIR=.next-visual next build`. `start:visual`: `NEXT_DIST_DIR=.next-visual SOILMATE_AI=off SOILMATE_CLIMATE=off next start --port 3101`. `test:visual`: `playwright test --config playwright.visual.config.mjs`.
  - `testMatch: "**/*.visual.ts"`; web server `bun run build:visual && bun run start:visual`; locale `en-US`, timezone `America/Denver`, reduced motion.
  - `toHaveScreenshot`: `animations: "disabled"`, `threshold: 0`, `maxDiffPixels: 0`, `stylePath: "./e2e/visual.css"`. Zero tolerance is deliberate: the default setting would hide small color changes.
  - `visual.css` hides `.progress-toasts` only.
  - Add `/.next-visual/` and `/e2e/**/*-darwin.png` to `.gitignore`, and `.next-visual/types/**/*.ts` to `tsconfig.json` if Next adds it.

- [ ] **Step 4: Write the tests.** Each calls `page.clock.setFixedTime(new Date("2026-06-15T12:00:00Z"))` first, waits for `document.fonts.ready`, and takes a full-page screenshot. Each runs at 1280×900 and 390×844 unless noted.

| Screenshot name | How to get there |
|---|---|
| `home` | `/` |
| `planner-1`, `planner-2`, `planner-3` | `openPlannerStep` |
| `planner-1-from-home` | `/`, then click "Start planning" |
| `planner-select-open` | Step 1 with the Garden Type list open; viewport only |
| `results` | `seedPlan`, then `/planner/result` |
| `results-layout` | The same, after clicking "Layout" |
| `results-print` | The same, with `page.emulateMedia({ media: "print" })`; 1280×900 only |
| `albums` | `seedPlan`, then `/albums` |

- [ ] **Step 5: Run `bun run test:visual -- --update-snapshots`, then `bun run test:visual` twice.** Expected: both plain runs pass. If a page differs between runs, find what moves and fix its cause in the test; don't raise the tolerance. Look at every image to confirm it shows the finished page, not a loading state.

- [ ] **Step 6: Commit** as `test: screenshot tests for every page`.

### Task 3: Reference screenshots in CI

**Files:**
- Modify: `.github/workflows/ci.yml`, `README.md` (Verification section)
- Create: `e2e/pages.visual.ts-snapshots/*-linux.png` (made by CI)

**Interfaces:**
- Produces: job `visual`; on failure, artifact `visual-results` holding `test-results/` and `e2e/pages.visual.ts-snapshots/`.

- [ ] **Step 1: Add the `visual` job:** install, Playwright Chromium, `bun run test:visual`, and upload the artifact on failure. Push.
  Expected: the job fails with "snapshot doesn't exist, writing actual", and the artifact holds a Linux image for every screenshot.

- [ ] **Step 2: Download the images** with `gh run download <run-id> -n visual-results`, compare each with its Mac version by eye, and commit the `*-linux.png` files as `test: reference screenshots`.

- [ ] **Step 3: Push, then re-run the job once from GitHub.** Expected: `visual` passes twice in a row. This is phase 1's finish line.

- [ ] **Step 4: Document it in the README:** how to run the screenshots, that Mac images are local only, and how to accept an intended change (delete the affected `*-linux.png`, push, download the new ones from the artifact, commit them). Commit as `docs: how screenshot tests work`.

---

## Round 2: foundations

### Task 4: The library package and CSS layers

**Files:**
- Create: `packages/ui/package.json`, `packages/ui/src/tokens/tokens.css` (empty `@layer ui {}` for now), `app/layers.css`, `app/layers.test.ts`
- Modify: `package.json`, `bun.lock`, `next.config.mjs`, `eslint.config.mjs`, `app/layout.tsx`, all 11 stylesheets under `app/`

**Interfaces:**
- Produces: workspace package `@soilmate/ui`, version `0.1.0`, `"private": true`, exporting `"./tokens.css"`. Layer order `legacy, ui, app`.

- [ ] **Step 1: Add the package.** Root `package.json` gets `"workspaces": ["packages/*"]` and the dependency `"@soilmate/ui": "workspace:*"`. `next.config.mjs` gets `transpilePackages: ["@soilmate/ui"]`.

- [ ] **Step 2: Add the boundary rule.** For `packages/ui/**`, ESLint's `no-restricted-imports` bans the patterns `**/app/**` and `**/lib/**`, with the message `The library can't depend on the app. Pass it in as a prop.`

Run: `echo 'import "../../../lib/types";' | bunx eslint --stdin --stdin-filename packages/ui/src/x.ts`
Expected: one error with that message.

- [ ] **Step 3: Write the failing layer test** in `app/layers.test.ts`:

```ts
test("every app stylesheet is in a layer", () => {
  // `stylesheets` is every .css file under app/ except layers.css.
  for (const { path, text } of stylesheets) {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    expect(`${path}: ${/^@layer (legacy|app)\s*\{/.test(css)}`).toBe(`${path}: true`);
    expect(`${path}: ${endOfFirstBlock(css) === css.length}`).toBe(`${path}: true`);
  }
});

test("layers.css sets the order", () => {
  expect(layersCss.trim()).toBe("@layer legacy, ui, app;");
});
```

`endOfFirstBlock(css: string): number` returns the index just past the brace that closes the first block. It catches rules added after the layer.

Run: `bun test app/layers.test.ts`. Expected: FAIL.

- [ ] **Step 4: Wrap each existing stylesheet** in `@layer legacy { … }` without changing anything inside, and create `app/layers.css`. In `app/layout.tsx`, import in this order: `./layers.css`, `@soilmate/ui/tokens.css`, `./globals.css`, `./theme.css`.

- [ ] **Step 5: Verify.**
  - `bun test app/layers.test.ts` passes.
  - `bun run build:visual && grep -l "@layer legacy" .next-visual/static/css/*.css` lists files, so the build kept the layers.
  - `bun run test:visual` shows **no differences**, compared with Mac images made from `main` first.

- [ ] **Step 6: Commit** as `refactor: put existing styles in a legacy layer and add packages/ui`. Push. CSS layers need Chrome 99, Firefox 97 or Safari 15.4 (all from early 2022); older browsers would show the pages unstyled. Expected: `visual` is green in CI.

### Task 5: Tokens

**Files:**
- Modify: `packages/ui/src/tokens/tokens.css`
- Create: `packages/ui/src/tokens/read-tokens.ts`, `packages/ui/src/tokens/tokens.test.ts`

**Interfaces:**
- Produces: `readTokens(css: string): Record<string, string>` (semantic names to final hex values, `var()` resolved) and `contrastRatio(a: string, b: string): number` (WCAG 2 formula).
- Produces: the token names below.

- [ ] **Step 1: Checkpoint, Alisa names the colors.** Show her this table and wait for her answer. The names are working names. Replace them here and in Tasks 6 to 8 before going on.

| Working name | Job | Day value |
|---|---|---|
| `--sm-cloth` | Page background, the binder's cloth | `#2f4a3a` |
| `--sm-frame` | Binder edges and deep green shadows | `#1f3328` |
| `--sm-page` | Album pages | `#f3ead2` |
| `--sm-paper` | Panels lying on a page | `#fbf6e6` |
| `--sm-field` | Inputs | `#fffdf5` |
| `--sm-ink` | Text, outlines, button shadows | `#2b2118` |
| `--sm-ink-muted` | Secondary text | `#5d5142` |
| `--sm-title` | Headings on paper | `#2f4a3a` |
| `--sm-accent-green` | Lighter green for dashed outlines | `#4f7a5e` |
| `--sm-action` | Main buttons, small red labels | `#b83c5a` |
| `--sm-on-action` | Text on main buttons | `#fff8e8` |
| `--sm-danger` | Errors and removing things | `#b83c5a` |
| `--sm-info` | Blue labels | `#2d6c8a` |
| `--sm-highlight` | Gold: selected, progress, XP | `#e3a72f` |
| `--sm-rule` | Lines on paper | `#d8c9a3` |
| `--sm-garden` | The garden panel's green | `#3f6b35` |
| `--sm-focus-on-cloth` | Focus ring on green | `#e3a72f` |
| `--sm-focus-on-paper` | Focus ring on cream | `#1f3328` |

- [ ] **Step 2: Write the failing tests** in `tokens.test.ts`:

```ts
const t = readTokens(css);

test.each([
  ["--sm-ink", "--sm-page"], ["--sm-ink", "--sm-paper"], ["--sm-ink", "--sm-field"],
  ["--sm-ink-muted", "--sm-page"], ["--sm-ink-muted", "--sm-paper"],
  ["--sm-title", "--sm-page"], ["--sm-action", "--sm-paper"], ["--sm-info", "--sm-paper"],
  ["--sm-danger", "--sm-field"], ["--sm-on-action", "--sm-action"],
  ["--sm-page", "--sm-cloth"], ["--sm-ink", "--sm-highlight"], ["--sm-garden", "--sm-paper"],
])("%s is readable on %s", (text, surface) => {
  expect(contrastRatio(t[text], t[surface])).toBeGreaterThanOrEqual(4.5);
});

test.each([
  ["--sm-focus-on-cloth", "--sm-cloth"], ["--sm-focus-on-cloth", "--sm-frame"],
  ["--sm-focus-on-paper", "--sm-page"], ["--sm-focus-on-paper", "--sm-paper"],
  ["--sm-focus-on-paper", "--sm-field"],
])("%s is visible on %s", (ring, surface) => {
  expect(contrastRatio(t[ring], t[surface])).toBeGreaterThanOrEqual(3);
});

test("contrastRatio matches known values", () => {
  expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  expect(contrastRatio("#e3a72f", "#fbf6e6")).toBeCloseTo(1.98, 2);
});

test("day values apply to the page, the day theme and day surfaces", () => {
  // `semanticSelector` is the selector list of the block that sets --sm-ink.
  expect(semanticSelector).toBe(':root, [data-theme="day"], [data-surface="day"]');
});
```

Run: `bun test packages/ui`. Expected: FAIL.

- [ ] **Step 3: Write `tokens.css`,** all inside `@layer ui`:
  - A `:root` block of primitives named by hue and step (for example `--sm-green-700`). Nothing outside this file uses them.
  - The semantic block, with the selector the test expects. Each token points at a primitive.
  - A `:root` block of scales, which don't change with the theme:

| Scale | Tokens and values |
|---|---|
| Type, `--sm-text-1` to `-10` | `0.6 0.75 0.85 1 1.15 1.3 1.5 1.9 2.4 3.2` rem |
| Space, `--sm-space-1` to `-7` | `4 6 8 12 16 24 32` px |
| Radius | `--sm-radius-s` 4px, `-m` 6px, `-l` 10px, `-xl` 14px, `-round` 999px |
| Border | `--sm-border-thin` 2px, `-thick` 3px, `-frame` 6px |
| Shadow | `--sm-shadow-pressed` `2px 2px 0`, `-raised` `3px 3px 0`, `-button` `4px 4px 0`, each with `var(--sm-ink)`; `-sheet` `0 12px 0 var(--sm-frame)` |
| Layer order | `--sm-z-raised` 1, `-bar` 100, `-menu` 200, `-toast` 300 |
| Motion | `--sm-fast` 120ms, `--sm-slow` 200ms |

  The shadow tokens use theme colors, so they go in the semantic block. A comment lists the three breakpoints: 560px, 760px and 980px.

- [ ] **Step 4: Run `bun test packages/ui`.** Expected: PASS. If a text pair fails, report it to Alisa; don't change a Day color to make it pass.

- [ ] **Step 5: Commit** as `feat(ui): color, type, space and shadow tokens`.

### Task 6: Old color names point at the tokens

**Files:**
- Modify: `app/theme.css`, `app/components/looks/album.css`, `app/components/diorama.css`

**Interfaces:**
- Consumes: the Task 5 names.
- Produces: `--al-*` as aliases, removed at 1.0. Day surfaces don't affect aliases, because an alias is resolved at the root; only styles that use the tokens directly respond.

- [ ] **Step 1: Make each `--al-*` in `theme.css` an alias:** green → cloth, green-dark → frame, green-light → accent-green, page → page, paper → paper, ink → ink, muted → ink-muted, red → action, blue → info, gold → highlight, rule → rule.

- [ ] **Step 2: Delete the seven repeated `--al-*` lines** from `.look-album` in `album.css`.

- [ ] **Step 3: In `diorama.css`,** alias `--dio-green` → garden and `--dio-red` → action. Leave `--dio-ink`, `--dio-cream` and `--dio-gold` as they are, since their values differ from the tokens. They are decided in phase 4.

- [ ] **Step 4: Run `bun run test:visual`.** Expected: no differences.

- [ ] **Step 5: Commit** as `refactor: old color variables use the tokens`.

### Task 7: A focus ring you can see

**Files:**
- Create: `e2e/focus.e2e.ts`
- Modify: `packages/ui/src/tokens/tokens.css`, and the stylesheets with gold rings: `theme.css`, `album.css`, `albums.css`, `diorama.css`, `zone-cards.css`, `planner-album.css`, `globals.css`

**Interfaces:**
- Consumes: `seedPlan` and `openPlannerStep` (Task 2); the `--sm-focus-on-*` tokens (Task 5).
- Produces: `--sm-focus-ring`, set by each surface. It defaults to `--sm-focus-on-cloth`.

- [ ] **Step 1: Write the failing test,** once for each page: home, planner steps 1 to 3, results, results in Layout view, and albums.

```ts
const stops = await collectFocusStops(page); // presses Tab until focus returns to the start
expect(stops.length).toBeGreaterThan(3);
expect(stops.filter((s) => s.contrast < 3)).toEqual([]);
```

`collectFocusStops(page: Page): Promise<{ name: string; contrast: number }[]>` lives in the test file. For each stop it finds the ring on the focused element or on a parent styled with `:has(:focus-visible)`: the outline color, or the `box-shadow` color when there is no outline. It compares that with the first opaque background behind the ring, which is the element's own background when `outline-offset` is negative and its parent's otherwise. No ring counts as contrast 0. It skips shapes inside an `svg`, which show focus by changing fill. One more test opens the Garden Type list and checks the highlighted option against its own background.

Run: `bun run test:e2e -- e2e/focus.e2e.ts`
Expected: FAIL, listing controls on cream with contrast between 1.7 and 2.

- [ ] **Step 2: Use `var(--sm-focus-ring)`** in every focus rule that is now gold, including the `box-shadow` on focused inputs in `theme.css`. Leave the card spotlight animation in `album.css` alone; it isn't a focus ring.

- [ ] **Step 3: Set the ring for each surface.** One rule in `theme.css` lists every container with a cream or white background and sets `--sm-focus-ring: var(--sm-focus-on-paper)`. Green areas inside them set it back. The failing stops from Step 1 are the list to work from.

- [ ] **Step 4: Run the test again.** Expected: PASS on every page. Then run `bun run test:visual`. Expected: no differences except `planner-select-open`, whose highlighted option may change color. Accept that one.

- [ ] **Step 5: Commit** as `fix: focus ring is visible on every surface`.

### Task 8: Style lint and the report

**Files:**
- Create: `stylelint.config.mjs`, `scripts/ui-report/measure.ts`, `scripts/ui-report/measure.test.ts`, `scripts/ui-report/index.ts`, `ui-budget.json`
- Modify: `package.json` (scripts `lint:css`, `ui:report`; dev dependencies), `.github/workflows/ci.yml`, `README.md`

**Interfaces:**
- Produces, in `measure.ts`:
  - `type SourceFile = { path: string; text: string }`
  - `measureCss(files: SourceFile[]): { hexColors: number; fontSizes: number; boxShadows: number; breakpoints: number; buttonStylesheets: number }`
  - `measureTsx(files: SourceFile[]): { rawButtons: number; rawInputs: number; libraryElements: number; adoption: number }`, where `adoption` is `libraryElements / (libraryElements + rawButtons + rawInputs)` and 0 when there are none. Library elements are JSX tags imported from `@soilmate/ui`.
  - `compareBudget(actual: Record<string, number>, budget: Record<string, number>): string[]`, which returns one message for each file over budget
- Produces commands: `bun run ui:report` (prints a Markdown table), `--check` (exits 1 when over budget), `--update` (rewrites the budget, and refuses to raise any number).

- [ ] **Step 1: Configure stylelint** for `app/**/*.css` and `packages/ui/**/*.css`:
  - `color-no-hex`; `function-disallowed-list: ["rgb", "rgba", "hsl", "hsla"]`
  - `scale-unlimited/declaration-strict-value` for `/color$/`, `background`, `fill`, `stroke`, `font-size`, `border-radius`, `box-shadow` and `z-index`, ignoring `transparent`, `inherit`, `currentColor`, `none`, `0`, `50%`
  - `media-feature-name-value-allowed-list: { "max-width": ["560px", "760px", "980px"] }`
  - All off for `tokens.css`. The two color rules are off for `**/*.art.css`.

Run: `printf '.x{color:#fff;font-size:13px}@media (max-width:700px){.x{top:0}}' | bunx stylelint --stdin --stdin-filename packages/ui/src/x.css`
Expected: errors for the color, the font size and the breakpoint.

- [ ] **Step 2: Write the failing tests** in `measure.test.ts`:

```ts
test("measureCss counts distinct values", () => {
  const css = ".btn{color:#FFF;font-size:1rem;box-shadow:none}.b{color:#fff;font-size:2rem}@media (max-width:560px){.b{color:#000}}";
  expect(measureCss([{ path: "a.css", text: css }])).toEqual({
    hexColors: 2, fontSizes: 2, boxShadows: 1, breakpoints: 1, buttonStylesheets: 1,
  });
});

test("measureTsx works out adoption", () => {
  const text = 'import { Button } from "@soilmate/ui";\n<><Button/><Button/><Button/><button/></>';
  expect(measureTsx([{ path: "a.tsx", text }])).toEqual({
    rawButtons: 1, rawInputs: 0, libraryElements: 3, adoption: 0.75,
  });
});

test("a file may go down but not up, and a new file starts at zero", () => {
  expect(compareBudget({ "a.css": 4 }, { "a.css": 5 })).toEqual([]);
  expect(compareBudget({ "a.css": 6 }, { "a.css": 5 })).toEqual(["a.css: 6 raw values, 5 allowed"]);
  expect(compareBudget({ "new.css": 1 }, {})).toEqual(["new.css: 1 raw values, 0 allowed"]);
});
```

Run: `bun test scripts/ui-report`. Expected: FAIL.

- [ ] **Step 3: Implement `measure.ts`,** matching how the spec's table was counted: distinct lowercase hex colors, distinct `font-size` and `box-shadow` values, distinct `max-width` breakpoints, and stylesheets with a selector containing `btn` or `button`. Raw inputs are `<input>` and `<textarea>`.

- [ ] **Step 4: Implement `index.ts`** and create `ui-budget.json` from today's stylelint counts per file.
  Run `bun run ui:report`. Expected: 38 raw buttons, 12 raw inputs, 7 button stylesheets, 9 breakpoints and 0% adoption.
  Then add `color: #123456` to `app/home.css` and run `bun run ui:report --check`. Expected: exit 1, naming `app/home.css`. Undo the edit.

- [ ] **Step 5: Add it to CI.** In `checks`, run `bun run ui:report --check` and append the table to `$GITHUB_STEP_SUMMARY`. Add both commands to the README's Verification section.

- [ ] **Step 6: Run everything:** `bun run test`, `lint`, `typecheck`, `build`, `test:e2e`, `test:visual`. Expected: all pass.

- [ ] **Step 7: Commit** as `build: style lint and design system report`, then push. Accept the `planner-select-open` images in CI if they changed. Expected: every job is green, and soilmate.dev loads.

- [ ] **Step 8: Show Alisa** the report table and before and after pictures of the focus ring, then write the phase 3 plan.
