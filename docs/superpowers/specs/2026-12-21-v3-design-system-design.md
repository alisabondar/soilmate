# SoilMate V3: the Album design system

Status: Approved by Alisa (2026-12-22)

## Why

SoilMate has a distinctive look (the Collector's Album) but no system behind it. Styles were layered phase by phase, so the same button, tab strip and color exist several times over. V3 turns the look into a component library that the app really uses, then keeps it going through a second release.

Claude's reading, not yet confirmed by Alisa: V3 is also evidence for roles that ask for "experience building and maintaining a design system or component library". So the library needs to be easy to show (public docs, changelog, measured results), and every claim about it has to be true.

## Where things stand (measured 2026-12-21)

| Measure | Before V3 | 1.0 target | After phase 4 (2026-12-24) |
|---|---|---|---|
| Distinct hex colors in CSS | 209 | Only in the token file and artwork files | 0 elsewhere |
| Distinct `font-size` values | 56 | 10 or fewer on screen, plus a small print set | 10, and one print size that scales them all |
| Distinct `box-shadow` values | 68 | 10 or fewer, apart from artwork | 6 |
| Distinct `max-width` breakpoints | 9 | 3 | 3 |
| Stylesheets that style buttons | 7 | 1 | 1, the library's |
| Raw `<button>` elements in `app/` | 38 | 0 outside the exceptions list | 0 (8 listed exceptions) |
| Raw `<input>` / `<textarea>` elements in `app/` | 12 | 0 outside the exceptions list | 0 (2 listed exceptions) |
| Tab strips with their own keyboard code | 2 | 0 (one shared `Tabs`) | 0 |
| Copies of the top bar markup | 6 | 1 | 1 |
| Gold focus ring contrast on cream | 1.98:1 on paper, 1.78:1 on the page color | At least 3:1 on every surface | At least 3:1, tested on every page |
| CI, screenshot tests, accessibility tests | None | All three on every PR | All three |

Causes worth knowing:

- `theme.css` restyles `globals.css` by matching its specificity, so many elements are styled twice.
- Brand colors are declared in both `theme.css` and `album.css`, and `diorama.css` has its own `--dio-*` set. Its red matches; its ink, gold and green differ (gold `#e3a72f` and `#e8b020`, green `#2f4a3a` and `#3f6b35`).

## Goals

1. A library, `@soilmate/ui`, in `packages/ui`, with its own version, changelog and docs.
2. The whole app uses it, and the old styles it replaces are deleted.
3. Public Storybook docs.
4. A 1.1 release that adds a dark theme, Night garden, through tokens alone.
5. A written, working maintenance process: changelog, deprecations, adoption count.

## Non-goals

- No publishing to npm. It can follow 1.0.
- No redesign. The Day theme keeps its look.
- No accounts, sharing, new AI features or paid services.
- No changes to planning logic, stored data formats or API routes.
- The app does not move to `apps/web`; it stays at the repo root so its Vercel setup is unaffected.

## Anti-goals

- A library the app only half uses.
- Components nobody needs. Each one must replace something that exists today.
- Claims of multi-team adoption. The honest claim is "built it, and maintain it in a live app".

## Constraints

- Next.js 15.5, React 19, strict TypeScript, Bun, plain CSS. No Tailwind and no CSS-in-JS.
- Jersey 15 stays the only typeface. It has one weight, so hierarchy comes from size and color, never bold.
- Every phase leaves `main` deployable. Work lands as pull requests, not one long-lived branch.
- The existing unit and end-to-end tests keep passing. A selector may be updated when markup changes; an assertion may not be weakened.
- **What isn't marked for change stays as it was.** The planned visual changes to Day are the focus ring, the merging of near-identical values, and the button changes listed under Components.
- **When a target number and today's look conflict, the look wins.** Record the higher number and why.

## Approaches considered

1. **A library package in this repo (chosen by Alisa, 2026-12-21).** Real boundaries, its own version, and two consumers (the app and Storybook). Costs some workspace setup.
2. **The same, published to npm.** A stronger signal, but it means supporting a public API before it has settled.
3. **Tidying the CSS in place.** Cheapest, but it leaves no library to show or maintain.

## Design

### Package

- `packages/ui`, private, joined through Bun workspaces. The app compiles its source with Next's `transpilePackages`, so there is no build step.
- It must not import from `app/` or `lib/`, and must not know about plants, plans or Rosie. A lint rule enforces this. The app passes those in: `SpeechBubble` has an avatar slot, and the app's `RosieSays` fills it.
- Radix stays underneath Select and Checkbox. Icons come from `lucide-react`, as now.

### Tokens

Two levels, as CSS custom properties:

- **Primitives:** the raw palette and scales. Only the token file uses them.
- **Semantic tokens:** named by job, such as page background, paper, ink, muted text, action, danger, rule and focus ring. Components and app CSS use only these.

Themes change only the semantic level. The scales cover type, spacing, radius, border, shadow, layer order and motion. The old `--al-*` and `--dio-*` names become aliases during migration and are deleted at 1.0. CSS variables don't work in media queries, so the three breakpoints are documented constants checked by lint.

**Merging values:** merge two only when they are hard to tell apart side by side; otherwise each keeps its own token. Body text moves by at most 2px and headings by at most 4px. The garden's green is visibly different from the brand green, so it stays a separate token; the two inks can merge. Every merge shows up in the screenshot review.

**Focus ring:** gold passes on the green cloth (4.55:1) but not on cream, so the ring is a token that each surface sets: gold on green, dark green on paper. Some planner controls already use a green ring on paper.

### Making old and new styles coexist

Old selectors such as `.planner-page input` would beat a component's single class. So all existing stylesheets go into one CSS cascade layer, `legacy`, ordered before the library's layer, `ui`, with an `app` layer last for new app styles. The library then wins regardless of specificity, and because the old files share a layer, their order among themselves doesn't change. `!important` works in reverse across layers, so the 18 existing uses (mostly print rules) need checking.

### Components

| Component | Replaces |
|---|---|
| Button | All the button looks in the next table. Can render as a link |
| IconButton | Season play button (keeps its own pixel-style icon) |
| TopBar | The six copies of `<nav>`, with slots for the level badge, links, main action and, in 1.1, the theme switch |
| Field | Label, hint and error markup in the planner |
| Input, Textarea | Raw inputs in the planner, plant table and chat |
| Select, Checkbox | `FormControls.tsx` |
| SegmentedControl | Starter / Ambitious, Season / Layout |
| Tabs | `NotesTabs` and the bed tabs. Arrow keys, Home and End everywhere; every notes panel still prints |
| Card | Repeated paper panels |
| Chip | Chat examples, season suggestions |
| Toast | The look of `ProgressToasts`; the app keeps the events and timing |
| Progress | The XP bars |
| SpeechBubble | The bubble in `RosieSays` |

Today's button looks, and where each one goes:

| Look today | Where | In the library |
|---|---|---|
| Rounded rectangle, offset shadow, red or cream | Home, planner, top bars | Primary and secondary |
| Outline only, on green | Home "See what you get", album toolbar | Ghost |
| Pill with a drop shadow, cream or gold | Results page | Primary and secondary, now rounded rectangles like the rest of the app (chosen by Alisa from the mockups, 2026-12-22). No pill shape in the library. Gold stays as a tone |
| Thin border, no shadow: 6px corners in the planner, pill for backups | Duplicate, Remove, Download backup | Quiet, one shape for both (a small visible change), with a danger tone |
| Underlined text | Album "Remove", season links | Text |

Option names (approved by Alisa, 2026-12-22): `variant` is `primary`, `secondary`, `ghost`, `quiet` or `text`; `tone` is `default`, `gold` or `danger`. A quiet delete button is `quiet` plus `danger`, not a sixth variant.

The dashed "add a bed" slot stays in the app: it is an empty card sleeve, not a button style.

These stay in the app because they are the product, not the system: the 3D garden, zone cards, trading cards, seed-packet fan, binder, sun compass and sprites. They still use tokens for text, borders and backgrounds. Colors that are part of a drawing live in files named `*.art.css`, the only app stylesheets where lint allows raw colors. The card colors set in TypeScript (`Album.tsx`, `app/page.tsx`) are also artwork.

Raw elements that must stay raw, such as garden patches or the month slider, go on a short exceptions list with a reason each.

### Checks

- **CI on GitHub Actions** (free for a public repo): lint, types, unit tests, build, end-to-end, screenshots.
- **Screenshots:** home, the three planner steps, results, and albums, each at phone and desktop size, plus the printed results page. They need a fixed browser clock, animations off, and a saved fixture plan loaded into browser storage, because a freshly generated plan depends on the server's date. CI's Linux images are the committed reference, since Macs draw text slightly differently.
- **Accessibility:** automated axe checks on every story and page, plus a unit test of contrast for every text and focus-ring token pair in every theme.
- **Style lint:** raw colors, sizes, shadows and breakpoints fail. During migration, old files carry a recorded violation count that can only go down.
- **Report:** one script prints the table at the top of this document plus an adoption figure: library components as a share of all interactive elements in `app/`. CI posts it in the job summary.

### Docs

Storybook, published free on GitHub Pages. Each component page has its variants, when to use it and when not to, and keyboard behavior. There are also pages for tokens, contributing and the changelog. It is separate from the app's deploy, so a broken Storybook can't block SoilMate.

### Night garden (1.1)

Mockups: `docs/mockups/v3-design-system.html` (open it in a browser). Its Night colors are a first draft.

- The binder at night: dark paper, light ink, the same shapes.
- **Collectible things stay light (chosen by Alisa from the mockups, 2026-12-22):** trading cards, seed packets, the home page's feature cards and the garden's label chips look the same at night, like real cards on a dark table. Phase 2 therefore includes a "Day surface" scope, which keeps Day colors for everything inside it even when the page is in Night.
- A Day / Night / Match my device switch in the top bar on every page. On phones, where the top bar is deliberately one row, it goes in the footer instead. Phase 4 builds the shared top bar and footer with a slot for it, so 1.1 doesn't touch page styles. The default is Day, so nobody's app changes unasked.
- The choice is saved on this device and applied before first paint, so there is no flash. Printing always uses Day.
- **Pass condition:** the 1.1 pull request adds a theme and a switch, and changes no existing component file and no page's styles. If it can't, fix the gap in a separate pull request first and record it in the changelog, because that is a true finding about the system.

### Maintenance

- **Versions:** Changesets, with git tags and a changelog. The library is 0.x during migration, 1.0 when the app is fully moved, 1.1 for Night garden.
- **Deprecation:** mark the old API, note the replacement in the changelog, keep both for at least one minor release, and remove it only in a major one. Don't invent a breaking change to demonstrate this.
- **Adding a component:** it needs two real uses, a story, keyboard and accessibility checks, and a changelog entry.

## Phases

Each phase is one or more pull requests, with a finish line that can be checked.

1. **Safety net.** CI and reference screenshots of today's app, with no visual change. *Done when* two runs in a row match.
2. **Foundations.** Package, layers, tokens, style lint and focus ring. *Done when* layering alone causes no screenshot change, and each later difference is one listed under Constraints.
3. **Components.** All of the table above, with stories. *Done when* every story passes axe.
4. **Migration.** The shared top bar and footer first, then planner, results, albums and home, deleting old CSS as each page moves. *Done when* the 1.0 targets are met and `globals.css`, `theme.css` and the `legacy` layer are gone.
5. **Docs and 1.0.** *Done when* Storybook is public and 1.0 is tagged. *Done 2026-12-28.*
6. **Night garden and 1.1.** *Done when* the pass condition holds and night screenshots are added. *Released 2026-12-28.*

   **Built 2026-12-28.** The theme is token values only, and the switch fits the slots phase 4 left for it. The pass condition didn't hold on the first try: Night garden needed these changes elsewhere, made in separate commits from the theme.
   - `TopBar`'s items sit closer together, so the bar still fits on one row with the switch in it.
   - `SegmentedControl` couldn't hide its labels. It has `iconOnly` now.
   - The month slider and the planner's locked steps had no color name of their own. They have `--sm-slider` and `--sm-locked`.
   - Two outlines used the color for a sheet's dark edge, and the chat's ruled lines used the color of an empty progress bar. They use the names meant for them. In Day this is barely visible.
   - The home page's binder cover turned into a black hole. It is a drawing, so it now keeps its Day colors, like the plant cards.

For phases 4 and 6, a fresh reviewer critiques the rendered pages (cut-off text, crowding, mismatched states), for at most two rounds. Alisa has the final say on looks.

## Alisa's part

- **Color token names**, before phase 2. Claude prepares the file with the values filled in and the names left open.
- **Button's option names**, before phase 3, starting from the five looks above. *Done 2026-12-22.*
- **One GitHub setting**, in phase 5: Settings → Pages → Source → GitHub Actions.
- Approving screenshot changes in each pull request.

## Left to the builder

Folder layout inside the package, exact scale values, the CSS file format for components, Storybook's builder, the lint plugins, whether `Tabs` uses Radix, and how pull requests are split within a phase.
