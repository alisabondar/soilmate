# V3 Phase 3: Components Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every component in the design's table, each with stories, keyboard support and accessibility checks, ready for the app to move onto in phase 4.

**Architecture:** Components live in `packages/ui/src/<name>/` as a React file, a CSS Module and a stories file, and are exported from one index. Storybook builds them into a static site, and Playwright tests that site in a real browser. The app's pages don't change in this phase, so soilmate.dev looks the same after every push.

**Tech Stack:** React 19, CSS Modules, `radix-ui` (already installed), Storybook 11 with `@storybook/react-vite`, `@axe-core/playwright`, Playwright 1.64.

**Spec:** [2026-12-21-v3-design-system-design.md](../specs/2026-12-21-v3-design-system-design.md), phase 3

## Global Constraints

- Work on `main`. Push only when every check passes, because each push goes live.
- `packages/ui` imports nothing from `app/` or `lib/`, and nothing in it mentions plants, plans or Rosie.
- Every stylesheet is one `@layer ui { … }` block and uses only `--sm-*` tokens. `bun run lint:css` must pass with no disables.
- Breakpoints: 560px, 760px and 980px only.
- Type is Jersey 15 at weight 400. Hierarchy comes from size and color, never bold.
- `Button`: `variant` is `primary`, `secondary`, `ghost`, `quiet` or `text`; `tone` is `default`, `gold` or `danger`.
- `Button` has no pill shape. `Chip` stays round.
- Icons come from `lucide-react` or are passed in.
- A component that uses hooks or Radix starts with `"use client"`.
- New dependencies are dev-only and free.
- Never touch `scripts/record-demo-linkedin.mjs`. Stage files by path.

## Decisions for Alisa to check

1. **Season / Layout becomes a rounded rectangle.** Today it is a pill, while Starter / Ambitious is a rounded rectangle. One component means one shape, and you chose rounded for the buttons. It shows in the app in phase 4.
2. **Small controls get slightly taller.** Several are hard to tap today: the album's "Remove" is 15px tall, and Starter / Ambitious is 25px. Every control will be at least 24px, the accessibility minimum, and buttons at least 32px.
3. **Seven new color tokens,** all from colors the app already has, except where noted:

| Token | Value | For |
|---|---|---|
| `--sm-action-hover` | `#8c2a45` | Main button, pointer over it |
| `--sm-highlight-hover` | `#f0bd55` | Gold button, pointer over it |
| `--sm-danger-soft` | `#faebe6` | Quiet danger button, pointer over it. Today's `#f6e1dc` is too dark for its red text (4.36:1) |
| `--sm-selected` | `#fff4d6` | Selected option or chip |
| `--sm-track` | `#efe3c2` | Empty part of a progress bar |
| `--sm-placeholder` | `#6b5d48` | Example text in fields. New: today's browser gray barely passes (4.52:1) |
| `--sm-focus-on-garden` | `#f3ead2` | Focus ring on the garden green, where gold is 2.92:1 |

## Left for phase 4

- The experience cards (radio buttons with a description), the plant quantity stepper and the planner's step list have no component in the design. They stay in the app, on the exceptions list with a reason each, unless a second use turns up.
- Changesets and git tags arrive with 1.0 in phase 5. Until then the changelog is written by hand.

## Review Focus

1. A long label or translation in a narrow space (320px wide): text wraps inside the control and nothing is cut off (Tasks 2, 5, 7).
2. A screen reader user makes a mistake in a form: the error is tied to its field, not just shown near it. Today it isn't (Task 3).
3. A dropdown opened near the bottom of a phone screen: every option can be reached (Task 4).
4. Someone prints a page with tabs: every panel prints, not just the open one (Task 5).
5. Someone has "reduce motion" on: nothing slides, lifts or fades (Task 1, checked for every story).

## File Structure

| File | Responsibility |
|---|---|
| `packages/ui/.storybook/main.ts`, `preview.tsx` | Storybook setup; loads the layer order, tokens and font; the `surface` parameter |
| `packages/ui/tsconfig.json` | Compiles JSX for Vite. The app's own setting, `preserve`, breaks Storybook's build |
| `packages/ui/src/css-modules.d.ts` | Types for `*.module.css` |
| `packages/ui/src/index.ts` | Everything the app may import |
| `packages/ui/src/<name>/<Name>.tsx`, `.module.css`, `.stories.tsx` | One component each |
| `packages/ui/src/cx.ts` | `cx(...names: (string \| false \| undefined)[]): string` joins class names |
| `packages/ui/tests/stories.ui.ts` | Checks run on every story |
| `packages/ui/tests/behavior.ui.ts` | Keyboard, forms, printing |
| `packages/ui/tests/open-story.ts` | `openStory(page: Page, id: string): Promise<Locator>` |
| `packages/ui/tests/serve.ts` | Serves the built Storybook on port 3102 |
| `playwright.ui.config.mjs` | Settings for these tests |
| `e2e/focus-ring.ts` | `measureRing` and `isVisible`, moved out of `e2e/focus.e2e.ts` so both suites share them |

---

### Task 1: Storybook and the checks every story gets

**Files:**
- Create: everything above except the component folders; `packages/ui/src/tokens/Tokens.stories.tsx`
- Modify: `packages/ui/src/tokens/tokens.css`, `tokens.test.ts`; `packages/ui/package.json`; root `package.json`; `e2e/focus.e2e.ts`; `.gitignore`; `eslint.config.mjs`; `stylelint.config.mjs`; `scripts/ui-report/index.ts`

**Interfaces:**
- Produces: commands `bun run storybook` (port 6006), `bun run build:storybook` (into `packages/ui/storybook-static/`, git-ignored) and `bun run test:ui` (builds, then tests). `openStory`. The story parameter `surface: "paper" | "cloth" | "garden"`, default `"paper"`, which sets the background and the focus ring. `--sm-font`.

- [ ] **Step 1: Write the failing token tests.** Add these pairs to `tokens.test.ts`. Text at 4.5: `danger` on `danger-soft`, `on-action` on `action-hover`, `ink` on `highlight-hover`, `ink` on `selected`, `placeholder` on `field`. Ring at 3: `focus-on-garden` on `garden`.
  Run: `bun test packages/ui`. Expected: FAIL, the new tokens are undefined.

- [ ] **Step 2: Add the seven tokens** from the table above, each through a primitive, plus `--sm-font: var(--font-jersey, "Jersey 15"), system-ui, sans-serif`. Run again. Expected: PASS.

- [ ] **Step 3: Set up Storybook.** Install as dev dependencies `storybook`, `@storybook/react-vite`, `@storybook/addon-a11y` and `@storybook/addon-docs` at 11.1.0, plus `vite`, `@axe-core/playwright` and `@fontsource/jersey-15`. Telemetry off. ESLint, stylelint and the report skip `storybook-static/`, or they would count the built CSS. `packages/ui/package.json` lists `react` as a peer dependency and `radix-ui` and `lucide-react` as dependencies, at the app's versions. `packages/ui/tsconfig.json` extends the root one with `"jsx": "react-jsx"`. The preview imports, in this order: the layer order, tokens, font.
  Add one story, `Tokens`, that shows every color with its name and job.
  Run: `bun run build:storybook`. Expected: exit 0, and `storybook-static/index.json` lists `tokens--colors`.

- [ ] **Step 4: Write `stories.ui.ts`.** It reads `index.json` and makes four tests per story:

```ts
test(`${id}: no accessibility problems`, …);   // axe tags wcag2a, wcag2aa, wcag21aa, wcag22aa → violations toEqual([])
test(`${id}: every focus ring is visible`, …); // Tab through; stops.filter((s) => !isVisible(s)) toEqual([])
test(`${id}: fits a 320px screen`, …);         // document.documentElement.scrollWidth <= 320
test(`${id}: still when motion is reduced`, …); // reducedMotion "reduce": every element's transition and animation duration is 0s
```

  Also `expect(stories.length).toBeGreaterThan(0)`, so an empty build can't pass.
  Prove the checks work: add a temporary story with gray text `#bbb` on paper and a 400px wide box. Run `bun run test:ui`. Expected: FAIL on the accessibility and 320px tests, naming that story. Delete it. Expected: PASS.

- [ ] **Step 5: Check nothing else moved.** Run `bun run test`, `lint`, `lint:css`, `typecheck`, `build`, `test:e2e`, `test:visual`. Expected: all pass, no screenshot differences.

- [ ] **Step 6: Commit** as `build(ui): Storybook, with checks for every story`.

### Task 2: Button and IconButton

**Files:** Create `packages/ui/src/button/*`, `packages/ui/src/icon-button/*`, `packages/ui/src/cx.ts`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
type ButtonLook =
  | { variant?: "primary"; tone?: "default" | "gold" }
  | { variant: "secondary" | "ghost"; tone?: "default" }
  | { variant: "quiet" | "text"; tone?: "default" | "danger" };
export type ButtonProps = ComponentProps<"button"> & ButtonLook & {
  size?: "sm" | "md" | "lg";   // default "md"
  /** Gives the look to the one child instead, such as a link. */
  asChild?: boolean;
};
export type IconButtonProps = Omit<ComponentProps<"button">, "aria-label"> & { label: string; children: ReactNode };
```

`type` defaults to `"button"`, so a button in a form never submits by accident. The union means a look nobody designed, such as a gold ghost, doesn't compile. `asChild` uses Radix `Slot`.

| Variant | Background, text | Border | Shadow |
|---|---|---|---|
| `primary` | `action`, `on-action`; gold: `highlight`, `ink` | thick, `ink` | `shadow-button`; `sm`: `shadow-raised` |
| `secondary` | `paper`, `ink` | thick, `ink` | `shadow-raised` |
| `ghost` | none, `page` | thick, `page` | none |
| `quiet` | `paper`, `ink`; danger: `danger` text and border | thin, `ink` | none |
| `text` | none, `ink-muted`, underlined; danger: `danger` | none | none |

| Size | Minimum height | Side padding | Type |
|---|---|---|---|
| `sm` | 32px | `space-4` | `text-3` |
| `md` | 40px | `space-5` | `text-4` |
| `lg` | 52px | `space-6` | `text-5` |

All have `radius-l`, except `quiet` with `radius-m` and `text` with no box and a 24px minimum height. Raised looks lift 1px on hover and press down 2px. Disabled is 60% opacity with no hover change. IconButton is a 44px circle: `selected` background, thick `ink` border.

- [ ] **Step 1: Write the stories and failing tests.** Stories: `AllLooks` (every allowed variant and tone in each size), `OnCloth` (ghost and secondary, `surface: "cloth"`), `Disabled`, `AsLink`, `LongLabel` (60 characters in a 200px box), and `IconButton/Default`.

```ts
test("a button doesn't submit its form unless asked", …);     // story form: click → submits 0; type="submit" → 1
test("asChild makes one link, with the look and no button", …); // role link count 1, role button count 0, minHeight "40px"
test("a disabled button ignores clicks", …);
test("an icon button is named by its label", …);              // getByRole("button", { name: "Play the season" })
```

  Add a type test in `Button.types.ts`: `// @ts-expect-error` above `<Button variant="ghost" tone="gold" />`.
  Run: `bun run test:ui`. Expected: FAIL, no such stories.

- [ ] **Step 2: Implement both.** Run `bun run test:ui` and `bun run typecheck`. Expected: PASS.
- [ ] **Step 3: Compare with the app by eye:** `AllLooks` next to today's home, planner and results buttons. Fix anything that isn't a listed change.
- [ ] **Step 4: Commit** as `feat(ui): Button and IconButton`.

### Task 3: Field, Input and Textarea

**Files:** Create `packages/ui/src/field/*`, `input/*`, `textarea/*`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
export function Field(props: { label: ReactNode; hint?: ReactNode; error?: ReactNode; required?: boolean; id?: string; children: ReactNode }): ReactElement;
/** For controls inside a Field. Returns {} outside one. */
export function useField(): { id?: string; "aria-describedby"?: string; "aria-invalid"?: true; "aria-required"?: true };
export function Input(props: ComponentProps<"input">): ReactElement;
export function Textarea(props: ComponentProps<"textarea">): ReactElement;
```

`Input` and `Textarea` spread `useField()` before their own props, so a prop always wins. `required` adds " *" to the label's text, as today, so "ZIP Code *" keeps its name. The error text is `danger`, with an icon so color isn't the only sign. Fields: `field` background, thin `ink` border, `radius-m`, 45px high, `text-4`. That is 16px, up from 15px, which also stops iPhones zooming in on focus. Invalid: `danger` border.

- [ ] **Step 1: Write the stories and failing tests.** Stories: `Field/Default`, `WithHint`, `WithError`, `Textarea`, `LongError`.

```ts
test("clicking the label focuses the input", …);
test("an error is announced with its field", …); // toHaveAccessibleDescription("Enter a 5-digit ZIP code"), aria-invalid "true"
test("hint and error are both read, hint first", …);
test("two fields with no id don't share one", …);
```

- [ ] **Step 2: Run, expect FAIL. Implement. Run, expect PASS.**
- [ ] **Step 3: Commit** as `feat(ui): Field, Input and Textarea`.

### Task 4: Select and Checkbox

**Files:** Create `packages/ui/src/select/*`, `checkbox/*`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
export type SelectOption = { value: string; label: string; description?: string };
export function Select(props: { value: string; onValueChange(value: string): void; options: readonly SelectOption[]; placeholder?: string; id?: string; "aria-label"?: string; disabled?: boolean }): ReactElement;
export function Checkbox(props: { checked: boolean; onCheckedChange(checked: boolean): void; label: ReactNode; children?: ReactNode; id?: string }): ReactElement;
```

Both keep Radix underneath and use `useField()`. They match `app/components/FormControls.tsx`, which phase 4 deletes. The open list uses `--sm-z-menu`, is never taller than `var(--radix-select-content-available-height)`, and scrolls inside. Its highlight ring sits inside the option.

- [ ] **Step 1: Write the stories and failing tests.** Stories: `Select/Default`, `WithDescriptions`, `InField`, `Checkbox/Default`, `Checked`.

```ts
test("keyboard: opens, moves, picks and returns focus", …); // Enter, ArrowDown, Enter → new value shown, trigger focused
test("Escape closes without changing the value", …);
test("the last of 40 options can be reached at the bottom of a phone screen", …); // 390 × 600, trigger at the bottom; End → option in viewport
test("the open list has no accessibility problems", …); // axe on the whole page
test("clicking a checkbox's label toggles it", …);
```

- [ ] **Step 2: Run, expect FAIL. Implement. Run, expect PASS.**
- [ ] **Step 3: Commit** as `feat(ui): Select and Checkbox`.

### Task 5: SegmentedControl and Tabs

**Files:** Create `packages/ui/src/segmented-control/*`, `tabs/*`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
export function SegmentedControl<T extends string>(props: { label: string; value: T; onValueChange(value: T): void; options: readonly { value: T; label: string; icon?: ReactNode }[] }): ReactElement;
export const Tabs: {
  Root(props: { value?: string; defaultValue?: string; onValueChange?(value: string): void; children: ReactNode; className?: string }): ReactElement;
  List(props: { label: string; end?: ReactNode; children: ReactNode }): ReactElement;
  Tab(props: { value: string; children: ReactNode }): ReactElement;
  Panel(props: { value: string; children: ReactNode }): ReactElement;
};
```

`SegmentedControl` uses Radix `RadioGroup`, so it reads as one choice out of several. `Tabs` uses Radix `Tabs`. Its four parts are separate exports of a client file, and `index.ts` groups them into `Tabs`, because Next can't read `Tabs.Root` off a client file from a server page. Panels are always in the page (`forceMount`) and are hidden with CSS inside `@media screen`, because Radix's own `hidden` attribute would also hide them on paper. Selected segment: `cloth` background, `on-action` text, `focus-on-cloth` ring, drawn inside. The tab's ring is drawn inside it too, since the row scrolls sideways and would clip it.

- [ ] **Step 1: Write the stories and failing tests.** Stories: `SegmentedControl/Default`, `WithIcons`, `Tabs/Default`, `OnCloth`, `ManyTabs` (12, so the row scrolls), `WithEnd`.

```ts
test("arrow keys, Home and End move between tabs and wrap around", …);
test("only the open panel shows on screen", …);
test("every panel prints", …); // page.emulateMedia({ media: "print" }) → all panels visible, tab list hidden
test("a focused tab in a long row scrolls into view", …);
test("arrow keys change a segmented control", …); // role radio, aria-checked moves
```

- [ ] **Step 2: Run, expect FAIL. Implement. Run, expect PASS.**
- [ ] **Step 3: Commit** as `feat(ui): SegmentedControl and Tabs`.

### Task 6: Card, Chip, Toast, Progress and SpeechBubble

**Files:** Create a folder for each in `packages/ui/src/`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
export function Card(props: ComponentProps<"div"> & { variant?: "sheet" | "box" | "item"; asChild?: boolean }): ReactElement; // default "box"
export function Chip(props: ComponentProps<"button"> & { selected?: boolean }): ReactElement;
export function ToastList(props: { children: ReactNode }): ReactElement;
export function Toast(props: { tone?: "default" | "highlight" | "success" | "notice"; children: ReactNode }): ReactElement;
export function Progress(props: { label: string; value: number; size?: "sm" | "md" }): ReactElement; // value 0 to 100
export function SpeechBubble(props: { avatar: ReactNode; live?: boolean; children: ReactNode }): ReactElement;
```

- **Card:** `sheet` is `page` with a 6px `frame` border, `radius-xl` and `shadow-sheet`. `box` is `page` with a thick `frame` border and `radius-l`. `item` is `paper` with a thick `ink` border, `radius-l` and `shadow-raised`. Each sets the paper focus ring.
- **Chip:** round, thin `ink` border, `field` background, at least 32px high. `selected` sets `aria-pressed` and the `selected` background; without the prop there is no `aria-pressed`.
- **ToastList:** one `role="status"` region, fixed at the bottom right with `--sm-z-toast`, that never blocks clicks. The app still decides which toasts show and for how long. Tones match today's: XP, level, badge and notice.
- **Progress:** a value outside 0 to 100, or not a number, is brought into range (not a number becomes 0). `sm` is 8px high and `md` 12px.
- **SpeechBubble:** the tail points at the avatar. `live` makes it `aria-live="polite"`.

- [ ] **Step 1: Write the stories and failing tests.** One story per variant or tone, plus `Chip/Wrapping` and `SpeechBubble/LongText`.

```ts
for (const [value, shown] of [[-5, "0"], [140, "100"], [NaN, "0"], [42.4, "42"]] as const)
  test(`progress ${value} shows ${shown}`, …); // aria-valuenow, and the bar never overflows its track
test("a toast doesn't block the button under it", …);
test("a new toast is announced", …);              // text appears inside the existing role="status"
test("a chip without selected isn't a toggle", …); // no aria-pressed
```

- [ ] **Step 2: Run, expect FAIL. Implement. Run, expect PASS.**
- [ ] **Step 3: Commit** as `feat(ui): Card, Chip, Toast, Progress and SpeechBubble`.

### Task 7: TopBar

**Files:** Create `packages/ui/src/top-bar/*`. Modify `index.ts`, `tests/behavior.ui.ts`.

**Interfaces:**

```ts
export function TopBar(props: { home: ReactNode; badge?: ReactNode; links?: ReactNode; themeSwitch?: ReactNode; action?: ReactNode }): ReactElement;
```

A `<nav aria-label="Main">` with `paper` background: `home` on the left, the rest on the right in the order listed. At 560px and below, as today, `links` and `themeSwitch` are hidden and everything stays on one row. Between 561px and 760px the right side may wrap, but nothing is cut off. The theme switch moves to the footer on phones, which phase 4 builds. The app passes its own `Link` elements in, so the library doesn't depend on Next.

- [ ] **Step 1: Write the stories and failing tests.** Stories: `Default` (all slots), `Minimal` (home only), `LongAction`.

```ts
test("one row at 320, 390 and 1280px", …);   // every visible slot's vertical center within 2px
test("nothing is cut off at 561px", …);      // every slot inside the bar, no sideways scroll
test("links and the theme switch leave the tab order on phones", …);
```

- [ ] **Step 2: Run, expect FAIL. Implement. Run, expect PASS.**
- [ ] **Step 3: Commit** as `feat(ui): TopBar`.

### Task 8: Prove the app can use it, then ship

**Files:** Modify `packages/ui/package.json` (export `"."` → `./src/index.ts`, version 0.2.0), `.github/workflows/ci.yml`, `README.md`. Create `packages/ui/CHANGELOG.md`.

- [ ] **Step 1: Try it in Next.** Temporarily add `app/ui-check/page.tsx`, a server component that renders `<Button asChild><Link href="/planner">…</Link></Button>`, a `Field` with an `Input`, a `Select` and `Tabs`. Run `bun run build`, open it, and check that the styles beat `legacy`, the link navigates and the controls work. Fix any problem in the library, then delete the page. This catches server-component and layer problems now, not in the middle of phase 4.
- [ ] **Step 2: Add a `ui` job to CI,** set up like `e2e`, that runs `bun run test:ui` and uploads the results on failure. Add `storybook` and `test:ui` to the README. Start the changelog with 0.1.0 (tokens) and 0.2.0 (one line per component).
- [ ] **Step 3: Run everything.** `test`, `lint`, `lint:css`, `ui:report --check`, `build`, `typecheck`, `test:ui`, `test:e2e`, `test:visual`. Expected: all pass, no screenshot differences.
- [ ] **Step 4: Fresh review** of the whole phase on the most capable model, then one fix pass.
- [ ] **Step 5: Commit** as `ci: test every component`, push, and check that every job is green and soilmate.dev loads.
- [ ] **Step 6: Show Alisa** the component library, then write the phase 4 plan.
