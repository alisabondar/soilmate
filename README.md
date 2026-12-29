# SoilMate

![SoilMate home page](app/opengraph-image.jpg)

SoilMate helps beginner gardeners turn a real growing space into an illustrated garden blueprint and planting guide. The planner combines user-provided dimensions and sunlight with real climate data and AI plant recommendations, then shows the result as a Collector's Album with an editable, animated pixel-art garden. Rosie the radish guides the planner and answers questions about the plan.

**Try it:** [soilmate.dev](https://soilmate.dev) · **Design system:** [alisabondar.github.io/soilmate](https://alisabondar.github.io/soilmate/)

## Architecture

The application is written in strict TypeScript and intentionally separates probabilistic recommendations from deterministic data and layout code:

1. The planner validates the ZIP code, garden type, dimensions, sunlight, plant categories, and free-form preferences (capped at 500 characters).
2. The server looks up the ZIP's USDA hardiness zone (phzmapi.org), median frost dates and growing-season length (Open-Meteo history), and a 7-day frost forecast (Open-Meteo). Each lookup has a timeout and is optional.
3. That climate data is injected into the prompt as authoritative context. The AI recommends plant groups, placement reasons, per-area alternatives, care tips, and planting-guide content using a structured response schema.
4. Server-side code validates the response and owns all bed geometry. Model-generated coordinates are never trusted or rendered. Plant spacing is clamped to ranges from the curated plant-facts file.
5. The layout engine allocates plant zones, tops up thin areas, and sets each group's quantity: **Ambitious** fills every zone to its spacing capacity; **Starter** plants a household-sized amount (`lib/plan/amounts.ts`).
6. The garden is drawn two ways: an isometric pixel-art Season view with animated plant sprites, and a to-scale Layout view (blueprint-style beds). Regular React controls handle editing and accessibility.

### Code layout

| Path | Responsibility |
|---|---|
| `lib/plan/` | Response schema, prompt, normalization, starter plan, and fill/alternatives/swap/shuffle logic |
| `lib/garden-plan.ts` | Re-exports `lib/plan/*` |
| `lib/types.ts` | Shared domain types; AI response types are inferred from the Zod schemas |
| `lib/garden-layout.ts` | Zone allocation and SVG model |
| `lib/climate.ts` | Zone, frost-date, and forecast lookups with an in-memory cache |
| `lib/plant-facts.json` | Spacing, maturity, sun, frost tolerance, category, easy-care flag, direct-sow vs. transplant, botanical family, and rotation group for common plants |
| `lib/companions.json` | Curated helpful and conflicting plant pairs with reasons |
| `lib/season.ts` | Season view timeline (plant / growing / pick / finished) and follow-up crops |
| `lib/ai/` | Gemini and OpenAI-compatible providers, the fallback chain, the TTL caches, and the rate limiter |
| `lib/chat/` | Garden chat: plan-based answers, plan summary, prompt, swap filtering, and Tab completion |
| `lib/rosie.ts` | Rosie's pixel-art generator (14 moods), exported to `public/rosie/` |

## Design system

`packages/ui` is SoilMate's own component library: 15 components and the tokens (colors, sizes, shadows) that every page is built from. [Its docs](https://alisabondar.github.io/soilmate/) show each one live, with when to use it and when not to.

- **Night garden**, the dark theme, is one block of token values in `tokens.css`. Building it turned up a few colors and one component option that needed fixing first. Plant cards stay light, and paper always prints in Day.
- `bun run storybook` opens the docs on your machine, on port 6006.
- [CONTRIBUTING.md](packages/ui/CONTRIBUTING.md) says how a component gets added, changed, retired and released.
- [CHANGELOG.md](packages/ui/CHANGELOG.md) lists what changed in each version. It isn't on npm.

## Local setup

1. Install dependencies with `bun install`.
2. Copy `.env.example` to `.env.local` and configure at least one AI provider.
3. Run `bun run dev`.

```bash
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.6-flash

# Optional fallbacks (OpenAI-compatible); both variables are required for each
GROQ_API_KEY=
GROQ_MODEL=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=

# Set to "off" to close the garden helper's AI route
SOILMATE_CHAT=
```

Providers are tried in order: Gemini, Groq, then OpenRouter. With none configured, the planner returns a local starter plan.

## Planner behavior

- The planner has three steps (Location & type, Your space, What to grow) with a progress indicator; Next checks only the current step, and finished steps can be revisited. Rosie explains each step in a speech bubble.
- Step 1 asks for experience: **First garden** (easy plants, about 3 kinds), **I've grown a few things** (4–5 kinds), or **Going big this year** (6+ kinds, trickier crops). It shapes the AI's plant choices and the starter plan, and sets the default amounts (Starter, or Ambitious for "going big").
- In-ground gardens collect total dimensions, the sunniest side (picked on a compass around the plot), and an optional section count.
- Raised beds and containers use repeatable dimension and sunlight cards, each with a **Duplicate** button.
- “Any” lets the AI recommend in-ground planting, raised beds, or containers from the available areas and preferences.
- Free-form preferences are treated as user intent, including named plants and requests for troubleshooting help.
- A live, to-scale preview of the entered plot, beds, or containers updates as dimensions change, with labeled dimensions and in-ground sections.

## Results and editing

- The header shows the inputs, the recommended setup ("Best fit") when the gardener picked "Any", and a short note when the plan is a starter plan because the AI was off or rate-limited.
- A **Starter / Ambitious** switch changes every group's quantity; the plant cards, planting guide, shopping list, and both garden views follow.
- Results open as a **Collector's Album**: one trading card per plant (difficulty, spacing, days to harvest, sun, what to buy) with Planted / Growing / Harvested stamps saved with the garden, so they survive swaps and shuffles (`lib/garden-progress.ts`) and a folded planting guide on each card. The page reads top to bottom: the plan summary and frost dates beside the garden (plant-group editing folds under "Edit plant groups"), the plant cards, season quests beside your level, then Garden notes tabs (shopping list, neighbors, tips, crop rotation) and the garden helper.
- **Saved albums:** every plan is saved automatically on this device (newest first, with no limit; a removed one can be put back until you leave the page) and listed on the **Your albums** page (`/albums`) with each plan's plants, ZIP, setup and bed sizes, so levels and stamps always have a plan to come back to (`lib/saved-albums.ts`). Each one also says what to plant and pick this month, from its frost dates, planting guide and stamps; no AI involved (`lib/this-month.ts`).
- **Gardener levels:** earn XP for real gardening steps — a new plan, stamping cards Planted/Growing/Harvested, ticking off season quests, saving a season, keeping your crop rotation, and asking the garden helper (capped daily). Ten levels from Seed Saver to Master Gardener, nine badges, and small pop-ups for XP and level-ups; each reward pays out once per action, and progress is stored on this device (`lib/progress.ts`).
- **The bed these cards fill** is the garden editor: an animated pixel garden (44 plant sprites in `public/sprites/`, close look-alikes for the other plants) with an **Edit plant groups** table: swap a group's plant, type a new quantity or a new size in square feet (its bed-mates share the rest, `lib/plan/resize-zone.ts`), or add a group in the table's last row. Binder tabs switch between beds.
- **Season view** shows each bed as an isometric 3D pixel garden. Drag the month slider (or press play) to watch every patch go from planting to growing, harvest, and finished, with a list of jobs for that month. **Layout view** draws every bed to scale as a brown blueprint sheet, each plant group labeled with its count, area, and how many would fit; click a group for its guide or drag one onto another to swap.
- **Follow-up crops:** after harvest, finished patches suggest a second crop that still matures before your first frost (matched to season, sun, and crop family), with seed-saving tips and a "seeds saved" mark. Follow-ups appear in later months and on the shopping list (`lib/season.ts`).
- The results page shows the hardiness zone, frost dates, growing-season length, and a frost warning when frost is forecast. A plan reopened later follows today's date: planting times are worked out again (`lib/plan/refresh.ts`) and `/api/climate` fetches a new forecast.
- On Ambitious, every zone is filled to the number of plants its size and spacing allow; areas of 8 sq ft or more get at least three plant groups.
- Click a patch to jump to its planting guide, or (in Layout view) drag one group onto another to swap them, within a bed or across beds.
- Hover a garden patch to see its quantity, what to buy, spacing, allocated size, and placement reason.
- Select a zone to jump to its planting-guide entry.
- Use a group's plant dropdown to swap in one of that area's alternatives (suited to its sun, your categories, preferences, and the season). The new plant takes over the same zone at its own spacing.
- Use **Shuffle Plants** to swap every area's plants for different alternatives instantly, without another AI call. **Undo** takes back any change to the plants, one at a time, until you leave the page (`lib/undo.ts`).
- Use Edit Inputs to change bed or container geometry and regenerate the plan.
- The planting guide is grouped into Plant now, Plant next month, and Plant later, with plant counts.
- **Add to calendar** downloads an `.ics` file with a sowing or planting date for each plant (from frost dates and frost tolerance) and the date its harvest window opens.
- The **Neighbors** tab lists commonly recommended pairings and conflicts among plants sharing an area, from the curated `lib/companions.json` table, plus general pairing tips.
- The **Shopping list** shows seeds to sow (with a germination buffer) or nursery starts to buy, plus soil-mix and compost volumes per area with an estimated bag count.
- **Crop rotation**: save each season's plan on this device (up to 8, in `localStorage`). The next plan is checked against the most recent other season, area by area (matched by name), and flags crops returning to the same rotation group (fruiting → legume → leafy → root). Each flagged area recommends the next group and offers one-click swaps from its alternatives.
- **Ask about my garden** answers follow-up questions. "When / how far apart / how many" questions about a plant in the guide are answered straight from the plan with no AI call; other questions go to the same AI providers with a compact plan summary, and suggested swaps appear as one-click buttons. Replies are cached for an hour, each client is limited to 20 AI questions per 10 minutes (500 a day across the site), and the chat shows a friendly notice when no provider is available. While typing, a grey completion suggests a full question about a plant in the plan; Tab (or →) accepts it. Set `SOILMATE_CHAT=off` to close the AI route.
- **Day, Night or Match my device**: a switch in the top bar, or in the footer on phones (not on the loading screens, which have no footer). The choice stays on this device (`lib/theme.ts`), and a small script in the page's head applies it before anything is drawn.
- Print the album, garden, planting guide, tips, neighbor check, and shopping list as a compact landscape plan.

Planner state is stored in `sessionStorage`, and saved albums, progress, and saved seasons for crop rotation are stored in `localStorage` on this device only; there are no accounts. **Download backup** (on the albums page, in each plan's toolbar, and in the note shown when a plan is first saved) saves all of it to a JSON file (`lib/backup.ts`). The theme is left out, since it belongs to the device. All keys start with `soilmate_`. The app was called FloraScape until December 2026; on the first visit after the rename, `instrumentation-client.ts` moves any `florascape_*` entries to their `soilmate_*` names before the page loads.

## Reliability

- AI responses use a JSON response schema and semantic validation.
- Each provider gets one retry for a 429, 5xx, or invalid response; other errors move straight to the next provider.
- If every provider fails, or none is configured, the server creates a local starter plan from the submitted dimensions, still filled and with alternatives.
- Successful plans are cached in memory for one hour per normalized input.
- AI plan calls are rate-limited to 10 per client per hour and 300 per day across the whole site; past either limit the planner serves the starter plan with a short notice. Cache hits don't count. Limits are in memory, so each server instance counts separately; use free-tier API keys with no billing attached as the hard cost cap.
- If a climate source fails, generation continues without it.
- Gardening recommendations still require local judgment and seed-packet instructions; frost dates are historical medians, not guarantees.

## Verification

```bash
bun run test
bun run lint
bun run lint:css
bun run ui:report --check
bun run ui:changes
bun run typecheck
bun run build
bun run test:ui
bun run test:e2e
bun run test:visual
```

GitHub Actions runs all of these on every push to `main` and every pull request. A push to `main` also publishes the design system docs, once `test:ui` passes.

`bun run test:e2e` runs the Playwright browser tests. It starts its own dev server on port 3100 (building into `.next-e2e`, so it can run beside `bun run dev`) with `SOILMATE_AI=off` and `SOILMATE_CLIMATE=off`, so every plan is the offline starter plan. To test a server that is already running, start it with `bun run dev:e2e` and set `E2E_BASE_URL=http://localhost:3100`.

`bun run test:visual` checks every page in every state listed in `e2e/states.ts`, using a production build on port 3101 and saved gardens from `e2e/fixtures/`: screenshots compared pixel for pixel with reference images, nothing running off the page from 320 to 1280 pixels wide, no accessibility problems in either theme, and every color coming from a token. The committed images (`e2e/pages.visual.ts-snapshots/*-linux.png`) are drawn by CI. On a Mac, fonts render differently, so make your own first (they're git-ignored): `bun run test:visual --update-snapshots`.

To accept an intended change without failing on `main`, delete the affected `*-linux.png` files on a temporary branch named `redraw-screenshots` and push it. CI fails there and uploads the new images in its `visual-results` artifact. Check them, commit them on `main`, and delete the branch.

`bun run ui:report` prints how far the app has moved onto the design system in `packages/ui`: raw colors, font sizes, shadows, buttons and more, next to the 1.0 targets. Stylesheets hold no raw colors, text sizes, corners or shadows: `bun run lint:css` and `--check` fail on any, so use a token from `packages/ui/src/tokens/tokens.css`. Drawings (`*.art.css`) may keep their own colors. Buttons and fields come from the library too; the few raw ones that stay are in `ui-exceptions.json`, each with its reason, and `--check` fails on any other.

`bun run test:ui` builds the component library's docs and checks every story in a real browser: accessibility and focus rings in both themes, a 320px screen, reduced motion and type, plus tests of keyboard use, forms, printing and the docs pages. A new story gets the shared checks automatically.

The plan route streams progress as newline-delimited JSON when the request sends `Accept: application/x-ndjson`; the loading screen shows each stage. Response schemas sent to AI providers are generated from the Zod schemas in `lib/schemas/`, which also validate API request bodies.

Specs and audit records live in `docs/` and `AUDIT.md`; early design mockups are in `docs/mockups/` (open the HTML files directly).

### Demo video

`docs/demo.mp4` is recorded by clicking through the app. With the offline server running (`bun run dev:e2e`) and `ffmpeg` on your PATH, run `node scripts/record-demo.mjs`. It uses a fresh browser profile, so your saved albums and XP aren't touched.

The older demo GIF, `docs/florascape-demo.gif` (from before the December 2026 redesign; the top of this README shows the current home page instead), was made from `docs/florascape-demo.mp4` with:

```bash
ffmpeg -i docs/florascape-demo.mp4 -vf "setpts=PTS/2,fps=12,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" docs/florascape-demo.gif
```

To record it with a screen recorder such as Screen Studio (its zoom and cursor effects follow real clicks), use presenter mode. It plays the same walkthrough in a visible app window with the real mouse pointer:

1. `brew install cliclick`, and allow your terminal app in System Settings → Privacy & Security → Accessibility (so it can move the pointer).
2. In Screen Studio, allow Screen Recording when it asks.
3. Run `bun run dev:e2e`, then `node scripts/record-demo.mjs --present`. A 1440×900 SoilMate window opens with a 5-second countdown (`--countdown 10` for longer); start recording that window during it.
4. Don't touch the mouse until the terminal prints "Demo finished", then stop and export in Screen Studio.

`--present --dry-run` checks the walkthrough headlessly without moving the pointer.

## License

MIT — see [LICENSE](LICENSE).
