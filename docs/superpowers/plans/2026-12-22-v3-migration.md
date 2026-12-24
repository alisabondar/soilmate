# V3 Phase 4: Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move every page of the app onto `@soilmate/ui`, delete the old styles it replaces, and meet the design's 1.0 targets.

**Architecture:** Each task moves one area: its markup starts using library components, its leftover styles move from the `legacy` layer to a small file in the `app` layer, and the old rules are deleted in the same commit. A new `base` layer below the library holds the page reset. At the end the `legacy` layer, `globals.css`, `theme.css` and the old color names are gone.

**Tech Stack:** Next.js 15.5, React 19, plain CSS with cascade layers, `@soilmate/ui`, Playwright 1.64, `@axe-core/playwright`. No new dependencies.

**Spec:** [2026-12-21-v3-design-system-design.md](../specs/2026-12-21-v3-design-system-design.md), phase 4

## Global Constraints

- Work on `main`, committing locally. **Nothing is pushed until Alisa has approved that release's before-and-after pictures.** Each push goes live.
- What isn't listed under "What will look different" stays as it was. If a target number and today's look conflict, the look wins, and the higher number is recorded with the reason.
- Body text moves by at most 2px and headings by at most 4px.
- No changes to planning logic, stored data or API routes.
- An end-to-end selector may change when markup does. An assertion may not be weakened.
- App styles go in `@layer app`, use only `--sm-*` tokens, and never select bare `button`, `input`, `a` or `select`. The `app` layer beats the library, so such a rule would restyle its components.
- Drawings (garden, sprites, trading cards, seed packets, compass plot, binder cover) keep raw colors, only in `*.art.css`.
- Breakpoints: 560px, 760px and 980px only. Jersey 15 has one weight, so `font-weight` rules are deleted, not moved.
- `packages/ui` imports nothing from `app/` or `lib/` and mentions nothing about plants or Rosie.
- `ui-budget.json` goes down with every task (`bun run ui:report --update`).
- Never touch `scripts/record-demo-linkedin.mjs`. Stage files by path.

## Decisions for Alisa to check

1. **Phones get a "Your albums" link in the footer.** Today the top bar hides it on phones and nothing else links there, so phone users can't get back to saved gardens.
2. **"Collecting your garden…" gets about 6px smaller on desktop** (45px to 39px). It's the one heading that breaks the 4px rule. Keeping it would add an eleventh size for one short-lived screen.
3. **Small problems on these pages get fixed as each one moves:**
   - Planner step 3 and the results page scroll sideways on a 320px screen, by 17px and 11px.
   - Five accessibility failures: pale text on closed bed tabs, garden patches whose labels aren't allowed on them, controls nested inside an image, a skipped heading level in the planner, and no main heading on the albums page.
   - Keyboard focus is lost after the last album Undo.
   - The speech bubble's tail is a black block in high-contrast mode.
4. **Three releases, each waiting for your OK on the pictures:** planner and shared bars, then results, then albums and home.

## What will look different

| Where | Change |
|---|---|
| Results buttons | Pills become rounded rectangles; the toolbar's drop shadow becomes the offset one (approved) |
| Season / Layout | Pill becomes a rounded rectangle, dark green when chosen (approved) |
| Small controls | At least 24px high, boxed buttons at least 32px (approved) |
| Notes panel, selected chips, play button | Slightly lighter, a small shadow, shadow down and right (told after phase 3) |
| Top bar | Bottom line 4px to 3px, without the soft shadow under it |
| Text | 38 sizes on screen become 10 |
| Quest checkboxes | The library's checkbox instead of the browser's |
| Near-identical colors | Two golds, two inks, and creams and browns that are hard to tell apart merge |

## The merge table

Sizes on screen today, in pixels, and the token each becomes:

| Today | Token |
|---|---|
| 8, 9.3 | `text-1` (9.6) |
| 10.9 to 12.5 | `text-2` (12) |
| 12.8 to 14.4 | `text-3` (13.6) |
| 14.9 to 16.8 | `text-4` (16) |
| 17.6 to 19.2 | `text-5` (18.4) |
| 20, 20.8 | `text-6` (20.8) |
| 23.2 to 27.2 | `text-7` (24) |
| 28.8 to 32 | `text-8` (30.4) |
| 35.2 to 43.2 | `text-9`, raised from 2.4rem to **2.45rem** (39.2) so that both ends stay within 4px |
| 51.2 | `text-10` (51.2) |

A `clamp()` size becomes two tokens with a switch at 760px.

- **Corners:** 2 and 3px become `radius-s`, 5px `radius-m`, 8 and 9px `radius-l`, 12 and 18px `radius-xl`, anything rounder `radius-round`.
- **Breakpoints:** 420 becomes 560; 640, 700 and 860 become 760; 900 and 960 become 980.
- **Colors:** by job, not by nearest value. Cream boxes someone types in or reads from are `field`; secondary text is `ink-muted`; see-through ink lines are `rule`; white text on green is `on-action`; `#e8b020` is `highlight`. The very dark green `#142219` becomes `frame`, except on the home cover, where the cover itself is `frame` and its edge would vanish. There it is part of the drawing.

## Review Focus

1. A tablet or a half-width window (561 to 980px): four breakpoints move and no screenshot covers these widths. Nothing should overlap or scroll sideways (Task 1).
2. Someone opens a page by clicking through the app, not directly, so stylesheets load in another order: it should look the same (Task 1).
3. Someone prints a results page: black on white, every notes panel, no buttons (Tasks 2 and 7).
4. Someone uses the planner by keyboard or screen reader and leaves answers blank: each error is read with its field, and typing in a field clears only its own (Task 4).
5. A returning visitor has a garden, stamps and chat saved from last week: everything opens unchanged (Tasks 5 to 8).

## File Structure

| File | Responsibility |
|---|---|
| `app/base.css` | Page reset, body text, link color, page size for print. Layer `base` |
| `app/utilities.css` | `no-print`, `print-only`, `visually-hidden`, `px` (even-width digits), `container`. Layer `app` |
| `app/components/site/SiteTopBar.tsx`, `SiteFooter.tsx`, `site.css` | The one top bar and footer |
| `app/components/card-frame.art.css` | The white-and-color double frame shared by all cards |
| `app/planner/planner.css`, `app/components/sun-compass.css`, `sun-compass.art.css` | Planner layout; the compass |
| `app/components/looks/album.css`, `album.art.css` | Results layout; trading cards and seed packets |
| `app/components/garden.css`, `garden.art.css` | Garden panel, zone cards, plant table; the 3D drawing |
| `app/components/notes.css`, `chat.css` | Notes sections and tables; chat |
| `app/planner/result/result-states.css`, `app/components/progress/progress.css`, `app/components/albums/albums.css`, `app/home.css`, `app/home.art.css` | Same jobs as today, on tokens |
| `ui-exceptions.json` | Raw elements that stay, with a count and a reason each |
| `e2e/layout.e2e.ts`, `accessibility.e2e.ts`, `theme.e2e.ts` | Fit at every width; axe on every page; every color comes from a token |

Deleted by the end: `app/globals.css`, `app/theme.css`, `app/components/pixel.css` (split into `sprites.art.css` and `rosie.art.css`), `diorama.css`, `zone-cards.css`, `planner-album.css`, `FormControls.tsx`, `NotesTabs.tsx`.

---

### Task 1: Widen the safety net

Today's 19 screenshots miss most of what this phase restyles. Add the rest first, while the app still looks right.

**Files:** Modify `e2e/pages.visual.ts`, `e2e/helpers.ts`, `app/layers.test.ts`, `scripts/ui-report/*`, `.github/workflows/ci.yml`, `README.md`. Create `e2e/layout.e2e.ts`, `e2e/accessibility.e2e.ts`, `ui-exceptions.json`, `e2e/fixtures/busy-plan.json`.

**Interfaces:**
- Produces: `openResults(page, fixture?)` and `seedPlan(page, fixture?)` in `e2e/helpers.ts`, where `fixture` is `"plan"` (default) or `"busy-plan"`. The busy plan has one bed, a chat with a question, an answer with a swap and an applied swap, two stamps, two finished quests, a follow-up crop and a saved earlier season with a repeat.
- Produces: `ui-exceptions.json`, `{ "file": string, "element": "button" | "input", "count": number, "reason": string }[]`, and `findUnlisted(raw, exceptions): string[]` in `measure.ts`.

- [ ] **Step 1: Add screenshots,** each at desktop and phone size unless noted:

| Name | How to get there |
|---|---|
| `planner-errors` | Step 1, press Next with everything empty |
| `planner-in-ground` | Step 2 for an in-ground plot in sections, South and West picked |
| `planner-two-beds` | Step 2, Duplicate pressed |
| `planner-chosen` | Step 3, Vegetables ticked |
| `loading` | Results with an input but no plan, the plan request held open |
| `results-error`, `results-empty` | The plan request fails; nothing saved |
| `results-busy` | The busy plan, every fold open |
| `notes-neighbors`, `notes-tips`, `notes-rotation` | The busy plan, that tab open, the notes section only |
| `albums-empty`, `albums-removed` | Nothing saved; one of two albums removed |
| `results-busy-print` | The busy plan, printed, desktop only |

- [ ] **Step 2: Run `bun run test:visual --update-snapshots`, look at every new image, then run `bun run test:visual` twice.** Expected: both pass.
- [ ] **Step 3: Write the fit test** in `layout.e2e.ts` for every page, planner step and both plans.

```ts
for (const width of [320, 390, 560, 600, 760, 800, 980, 1024, 1280])
  test(`nothing runs off the page at ${width}px`, …); // scrollWidth <= width, and no text cut off inside a control
```

The two known failures at 320px are marked `test.fail()` with the task that fixes each (4 and 6).

- [ ] **Step 4: Write the page axe test** in `accessibility.e2e.ts`: every page, planner step and state from Step 1, at both sizes, zero violations. The five known failures go in a `KNOWN` list of `{ page, rule, task }`. The test also fails when a listed problem is no longer there, so the list can only shrink. Run it on a page with an unlabeled input first and watch it fail.
- [ ] **Step 5: Write the one-owner test** in `layers.test.ts`: in the `app` layer, no two files style the same class. A drawing file and the file it's named after (`album.art.css` and `album.css`) count as one. Test the helper on inline examples of both. This makes load order harmless (Review Focus 2).
- [ ] **Step 6: Add exceptions to the report,** test first with inline examples: listed raw elements don't count against adoption; `--check` fails on a raw element that a listed file has too many of, or on a listing that's no longer needed. `--check` starts enforcing unlisted ones in Task 9. The list, with reasons:

| File | Raw | Why it stays |
|---|---|---|
| `GardenDiorama.tsx` | 1 range input, 1 button | Month slider and its month labels; the library has no slider |
| `ZoneCards.tsx` | 1 button | A garden patch, sized to scale and draggable |
| `SunSidePicker.tsx` | 2 buttons | Compass sides, placed around the plot |
| `Album.tsx` | 1 button | Stamps on a trading card |
| `AlbumShelf.tsx` | 1 button | A whole saved album is the control |
| `planner/page.tsx` | 2 buttons, 1 radio input | Step tabs, the empty "add a bed" sleeve, experience cards |

- [ ] **Step 7: Let CI redraw images without breaking `main`.** Add `workflow_dispatch` to `ci.yml`. From here on, Linux images come from a temporary branch: delete the affected ones there, push it, run `gh workflow run ci.yml --ref redraw-screenshots`, download the `visual-results` artifact, commit the images on `main`, and delete the branch. Vercel gives that branch a preview address; it doesn't touch the live site. Update the README.
- [ ] **Step 8: Run everything, commit** as `test: screenshots, fit and accessibility for every page state`, and push with the Linux images from Step 7. No app code has changed, so this needs no approval.

### Task 2: The base layer, print colors, and library gaps

**Files:** Create `app/base.css`, `app/utilities.css`, `app/components/card-frame.art.css`. Modify `app/layers.css`, `app/layers.test.ts`, `packages/ui/.storybook/layers.css`, `stylelint.config.mjs`, `packages/ui/src/{tokens,tabs,segmented-control,speech-bubble}/*`, `packages/ui/tests/behavior.ui.ts`, `packages/ui/CHANGELOG.md` (0.3.0), every old stylesheet (dead rules only).

**Interfaces:**

```ts
// A panel with a tab-shaped title instead of tabs: a garden with one bed, or "All beds".
Tabs.Static: (props: { title: ReactNode; end?: ReactNode; children: ReactNode }) => ReactElement;
// SegmentedControl options gain an optional title, for Starter / Ambitious.
options: readonly { value: T; label: string; icon?: ReactNode; title?: string }[];
```

New tokens: `--sm-shadow-box` (`0 8px 0` in `frame`), `--sm-shadow-page` (`10px 12px 0` in `frame`), `--sm-shadow-rest` (`0 3px 0` in `rule`), `--sm-shadow-selected` (inset 3px `highlight`), `--sm-print-size` (`9.5pt`).

- [ ] **Step 1: Write the failing tests.**

```ts
test("the layers are in order", …);                     // "@layer base, legacy, ui, app;"
test("everything prints black on white", …);            // Card, Tabs and [data-surface="day"]: white background, black text, no shadow
test("a static tab isn't announced as a tab", …);       // no role tab, tablist or tabpanel
test("a segmented option can explain itself", …);       // title attribute
test("the bubble's tail is hidden in high-contrast mode", …);
```

- [ ] **Step 2: Implement.**
  - The page reset (`*`, `html`, `body`, `a`) moves from `globals.css` and `theme.css` into `base`. In the `app` layer, `* { padding: 0 }` would strip the padding from every library component.
  - Printing is one block in `tokens.css` that turns surfaces white, text and lines black and shadows off, for `:root` and `[data-surface="day"]`. It replaces the old `!important` print rules. `base.css` sets the root size to `--sm-print-size`, so every size shrinks with it.
  - In `*.art.css`, lint allows raw colors in `background`, `fill`, `stroke`, `color` and `box-shadow`. Font sizes, corners and layer order still need tokens.
- [ ] **Step 3: Delete dead CSS.** Remove rules for classes that no longer appear in any component (about 40 classes, including the old guide cards, quantity stepper, sketch toggles, hero, `.steps` and the print guide table). Classes built from parts (`stage-*`, `motion-*`, `lit-*`, `is-growing`, `is-harvested`) look unused to a search but aren't; keep them.
- [ ] **Step 4: Run `test:visual` and `test:ui`.** Expected: no screen image changes. If a print image does, only by losing leftover tints; look at it before accepting.
- [ ] **Step 5: Commit** as `feat(ui): print colors, static tabs and option titles` and `refactor: base layer, and delete unused styles`.

### Task 3: Shared top bar, footer, toasts and speech bubble

**Files:** Create `app/components/site/{SiteTopBar,SiteFooter}.tsx`, `site.css`, `app/components/rosie.art.css`, `sprites.art.css`. Modify all four pages, `RosieSays.tsx`, `Rosie.tsx`, `PixelSprite.tsx`, `progress/{LevelBadge,ProgressToasts,GardenerPanel}.tsx`, `progress.css`, `albums/NavAlbumsLink.tsx`.

**Interfaces:**

```ts
export function SiteTopBar(props: { badge?: boolean; links?: ReactNode; action?: ReactNode }): ReactElement; // fills TopBar's home and badge
export function SiteFooter(props: { themeSwitch?: ReactNode }): ReactElement; // "Your albums" shows at 560px and below
```

`badge` defaults to `true`; the two loading screens pass `false`. Both components take a theme switch in 1.1 without page changes.

- [ ] **Step 1: Write the failing tests:** on a phone, "Your albums" in the footer opens `/albums`; every page has exactly one `<nav aria-label="Main">` and one footer; each toast kind keeps its text and timing.
- [ ] **Step 2: Implement.** Six `<nav>` copies become `SiteTopBar`. "Edit Inputs" is a secondary `Button` in the action slot, so it stays on phones. `ProgressToasts` renders `ToastList` and `Toast` (XP default, level highlight, badge success, notice notice). Level bars use `Progress`. `RosieSays` fills `SpeechBubble`. The app keeps a `progress-toasts` wrapper around `ToastList`, so `e2e/visual.css` still hides only the pop-ups; toast tests look inside `role="status"`.
- [ ] **Step 3: Delete the old rules** for nav, logo, footer, toasts, level bars and the bubble from `globals.css`, `theme.css`, `progress.css` and `pixel.css`.
- [ ] **Step 4: Run e2e and visual.** Expected: e2e passes; every image differs only in the bars and the bubble.
- [ ] **Step 5: Commit** as `feat: one shared top bar and footer`.

### Task 4: Planner

**Files:** Modify `app/planner/page.tsx`, `SunSidePicker.tsx`. Create `app/planner/planner.css`, `app/components/sun-compass.css`, `sun-compass.art.css`. Delete `planner-album.css`.

- [ ] **Step 1: Write the failing tests.**

```ts
test("each planner error is read with its field", …);       // toHaveAccessibleDescription on ZIP, Garden Type, Width, Sun exposure
test("a missing plant choice is read with the group", …);    // role group "What would you like to grow? *"
test("the compass error is read with the compass", …);
test("fixing one field leaves the other errors", …);
test("a click anywhere on a plant card toggles it once", …); // card art, label, box
```

Remove `test.fail()` for planner step 3 at 320px and the planner's `KNOWN` heading entry.

- [ ] **Step 2: Implement.** Fields use `Field` with `Input`, `Select` or `Textarea`, and `required` instead of a typed `*`. The plant choices and compass use `FieldGroup`. Each plant's `Checkbox` gets `className="plant-check"`, and the card's click handler ignores clicks inside it. Duplicate is `quiet`, Remove is `quiet` with `danger`, Back is `secondary`, Next and Generate are `primary` at size `lg`. Bed headings become `h2` with the same look. Beds and plant cards use the shared card frame with `--sm-field` inside, so they can go dark in 1.1.
- [ ] **Step 3: Delete** the planner's rules from `globals.css`, `theme.css` and `planner-album.css`.
- [ ] **Step 4: Run e2e, visual, layout and accessibility.** Compare every planner image with its old one, side by side.
- [ ] **Step 5: Commit** as `feat: the planner uses the design system`.
- [ ] **Step 6: Release 1.** Send Alisa the before-and-after pictures and list anything the table above doesn't cover. After their OK: redraw the Linux images, run every check, push, and confirm CI and soilmate.dev.

### Task 5: Results: the plan, cards and season

**Files:** Modify `looks/Album.tsx`, `SeedPacketFan.tsx`, `progress/GardenerPanel.tsx`, `looks/album.css`. Create `looks/album.art.css`.

- [ ] **Step 1: Write the failing tests.** The toolbar has no raw buttons. Starter and Ambitious keep their explanations. Stamps, quests and "Show all" still work with a mouse and the keyboard. Trading cards and seed packets carry `data-surface="day"`. The busy plan opens with its stamps, quests and chat as saved.
- [ ] **Step 2: Implement.** The toolbar uses `secondary` buttons and a `ghost` link. Starter / Ambitious is a `SegmentedControl`. Quests use `Checkbox` with the XP as its children, and their bar uses `Progress` at its own striped color in `album.art.css`. "Show all" is a `text` button. The binder is a `Card` `sheet`; the banner, quests, badges and harvest shelf are `box`. The stamp class becomes `album-stamp`, so no app stylesheet names buttons.
- [ ] **Step 3: Delete the old rules, run e2e, visual, layout and accessibility, and commit** as `feat: the results album uses the design system`.

### Task 6: Results: the garden and plant table

**Files:** Modify `GardenDiorama.tsx`, `BedEditor.tsx`, `ZoneCards.tsx`. Create `garden.css`, `garden.art.css`. Delete `diorama.css`, `zone-cards.css`, `FormControls.tsx`.

- [ ] **Step 1: Write the failing tests.**

```ts
test("arrow keys, Home and End move between beds", …);
test("only the open bed is drawn and printed", …);       // one garden drawing on the page
test("Season and Layout switch from the keyboard", …);   // now radios: getByRole("radio", { name: "Layout" })
test("Esc undoes a number being typed, Enter keeps it", …);
```

Remove the results page's 320px `test.fail()` and the garden's three `KNOWN` entries.

- [ ] **Step 2: Implement.** Several beds use `Tabs` with `overflow="scroll"` and **one** `Tabs.Panel` whose value is the open bed; a panel per bed would draw and print them all. One bed and "All beds" use `Tabs.Static`. The switch is a `SegmentedControl` in the `end` slot, Play an `IconButton`, follow-up crops `Chip`, Remove and "Mark seeds saved" `text` buttons. The table uses `Select` and `Input`, and "+ Add group" is a gold `primary`. The drawing's `role` becomes `group`, and patches that can't be clicked get `role="img"`, so their labels are allowed. Label chips get `data-surface="day"`.
- [ ] **Step 3: Delete the old rules, run e2e, visual, layout and accessibility, and commit** as `feat: the garden and plant table use the design system`.

### Task 7: Results: notes, chat, loading and print

**Files:** Modify `result/page.tsx`, `PlanExtras.tsx`, `CropRotation.tsx`, `GardenChat.tsx`, `result-states.css`. Create `notes.css`, `chat.css`. Delete `NotesTabs.tsx`.

- [ ] **Step 1: Write the failing tests.**

```ts
test("all four notes tabs are in view on a phone", …);
test("every notes panel prints, and no button does", …);
test("the grey completion lines up with what's typed", …); // text starts within 1px of the input's own
test("a swap in chat can be applied once", …);
```

- [ ] **Step 2: Implement.** Notes use `Tabs`, wrapping. Chat examples, chat swaps and rotation swaps are `Chip`. The chat box is an `Input` whose padding and size the completion copies from the same tokens. Ask and "Save this season" are gold `primary`, season Remove a `quiet` `danger`. "Use Starter Plan" and "View Example" are `secondary`. Loading, error and empty screens are a `Card` `sheet`.
- [ ] **Step 3: Delete the old rules,** including the `!important` ones. Run e2e, visual, layout and accessibility, and check both printed images.
- [ ] **Step 4: Commit** as `feat: notes, chat and loading use the design system`.
- [ ] **Step 5: Release 2,** the same way as Release 1.

### Task 8: Albums and home

**Files:** Modify `AlbumShelf.tsx`, `BackupBar.tsx`, `albums.css`, `app/albums/page.tsx`, `app/page.tsx`, `home.css`. Create `home.art.css`.

- [ ] **Step 1: Write the failing tests.** After the last Undo, focus lands on the album that came back. The shelf's heading is the albums page's `h1` (the shelf is used nowhere else). The home page's six feature cards and four sample cards carry `data-surface="day"`. Remove the albums `KNOWN` entry.
- [ ] **Step 2: Implement.** The shelf is a `Card` `sheet`; each saved album is a `Card` `item` around its raw button. Remove is a `text` button, Undo a `text` button that takes a `ref`, Download backup `quiet`. Home's links are `Button asChild`: `primary` at size `lg`, and `ghost`. The binder cover, rings and sample cards go in `home.art.css`.
- [ ] **Step 3: Delete the old rules, run e2e, visual, layout and accessibility, and commit** as `feat: albums and home use the design system`.

### Task 9: Remove the old layer and prove it

**Files:** Delete `globals.css`, `theme.css`. Modify `layers.css`, `layers.test.ts`, `package.json` (`lint:css` covers `app/**/*.css`), `ci.yml`, `README.md`, the design doc's targets table, `CHANGELOG.md`. Delete `ui-budget.json` and the report's `--update` mode: `--check` now allows no raw values in any file, and still ignores lint switched off in comments.

- [ ] **Step 1: Write the failing tests.** `layers.css` reads `@layer base, ui, app;` and no file mentions `legacy`, `--al-` or `--dio-`. Then the test that makes Night garden safe to build:

```ts
// Sets every semantic color to one test color. Whatever keeps another color isn't using a token.
test("every color comes from a token", …); // all pages; skips drawings and [data-surface="day"]
```

- [ ] **Step 2: Fix what they find,** then turn on `--check` for unlisted raw elements.
- [ ] **Step 3: Run `bun run ui:report`.** Expected: 0 hex colors, 10 or fewer font sizes, 10 or fewer shadows, 3 breakpoints, 0 stylesheets that style buttons, 0 unlisted raw elements, 100% adoption. If a number is missed because the look won, record it and the reason in the design doc.
- [ ] **Step 4: Fresh code review** of the whole phase on the most capable model, then one fix pass, test first.
- [ ] **Step 5: Fresh design review.** A new reviewer looks only at the rendered pages (every screenshot, plus 600px and 800px wide) for cut-off text, crowding and mismatched states. Two rounds at most.
- [ ] **Step 6: Commit** as `refactor: delete the old styles`, then **Release 3,** the same way as Release 1.
- [ ] **Step 7: Show Alisa** the final report next to the starting numbers, then write the phase 5 plan.
