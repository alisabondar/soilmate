# Rosie: SoilMate's logo and garden helper

Status: Implemented (2026-12-05)

## Why

FloraScape became SoilMate: "your ultimate guide to building your dream outdoor garden, guiding beginners to flourishing harvests." The "Mate" is the point, so the identity is a character, not a symbol: a friendly buddy who is both the logo and the face of the garden helper. Today the logo is the word "SoilMate" in Jersey 15 and the icon is a plain leaf; the helper in chat has no face.

## What Alisa chose

- **Rosie, the radish**, out of four buddies (pot, mole, seed, radish). Earlier character and symbol ideas were rejected as ugly; the bar is "cute and clearly expressive".
- **32-pixel detail** (over 16 and 24), so her expressions read.
- Mockups: round 3 and round 4 of the brainstorm (`round4-final.html` in the session scratchpad); the 32 px grids come from the shape-based generator in that file.

## Goals

1. Rosie is the app icon and favicon.
2. Rosie sits beside the "SoilMate" wordmark in the header on every page (5 `.logo` links today: home, planner twice, result twice).
3. Rosie is the garden helper's face in chat (`GardenChat.tsx`).
4. Fourteen expressions, each wired to a real moment in the app (table below).
5. A new link-preview image (`app/opengraph-image.jpg`) shows the renamed app.

## Non-goals

- No animation, and no Rosie in onboarding yet.
- No re-recorded demo video (Alisa does that).
- No palette or font change: the app stays cream, forest green, brick red, Jersey 15.

## Anti-goals

- Blurry or uneven pixels: every Rosie is drawn at an integer scale with crisp edges.
- A Rosie that looks different from the mockup she approved.

## Constraints

- Pixel art in the app's sprite palette.
- At 16 px (browser tab) the 32 px Rosie turns to mush, so the favicon uses the simple 16-pixel Rosie from round 3. Everything 32 px and up uses the 32-pixel Rosie.
- Next.js file conventions: `app/icon.svg` for the favicon, `app/apple-icon.png` (180 px) for iOS home screens.

## Approaches considered

1. **Static SVG files exported once from the generator** (chosen). `lib/rosie.ts` holds the shape-based generator from the mockup, and `scripts/sprites/export-rosie.ts` writes `public/rosie/<mood>.svg`; the app ships plain files. Easy to tweak a pixel and re-export; nothing runs in the browser.
2. A React component that draws Rosie at runtime. More code shipped for no visible gain.
3. Hand-edited PNG sprite sheet. Harder to change, and PNGs scaled by the browser can blur.

## Details

Approved by Alisa 2026-12-05, except the expression list, which she asked for afterwards ("wire in as many Rosie expressions as you can, 10-15"):

- **Helper name:** the chat label "Garden helper" becomes "Rosie".
- **Header:** Rosie at 2x (64 px) left of the wordmark; 1x (32 px) on narrow phones.
- **Link preview:** a fresh 1200×630 screenshot of the home page with Rosie in the header, same style as the current image, so LinkedIn shows the real product.

### Fourteen expressions and where each appears (Claude's map, shown to Alisa as a sheet)

| Mood | Where she shows it |
|---|---|
| hello | Header logo on every page (5 links); avatar on helper answers; the empty chat (replaces the speech-bubble icon) |
| curious | Top of the planner, beside "Garden Planner" |
| thinking | Chat while waiting ("Thinking…"); the "Collecting your garden…" screen |
| happy | Album headline once a plan is ready; "+N XP" toasts |
| excited | "Level up!" toast |
| proud | New badge toast |
| love | "Nice rotation!"; "Seeds saved" |
| wink | Chat notes "From your plan"; the Tips section |
| worried | A new one-line note when the forecast has frost (`climate.forecast.frostWarning`, computed today but never shown); "Too late for another crop before frost" |
| oops | A new one-line note under the step label when any planner answer has an error: "A few answers need a look." |
| sad | Chat notices when the helper can't be reached; the plan's AI error; a failed backup or restore |
| sleepy | Chat notice when the helper is turned off (HTTP 404); "No planting windows yet." |
| surprised | "No planner inputs were found." |
| relieved | Backup saved or restored |
| curious | New: the home page's album shelf when it is empty, "No albums yet. Every garden you plan is saved here on this device." (the shelf used to hide itself) |
| love | New: the first time a plan is saved, a note on the result page, "Saved to your albums on this device." (saving used to be silent; reopening an album doesn't repeat it) |

The last two rows add UI that didn't exist; Alisa asked for both on 2026-12-05. The result page's "Your other albums" shelf still hides itself when empty, since having no other albums there is normal.

Found while mapping, fixed in the same work: restoring a backup dispatches a plain `Event` that the toast listener reads `.detail.xpGained` from, so the listener throws on every restore (`BackupBar.tsx:64`, `ProgressToasts.tsx:22`).

The frost note's copy: "Frost is in the forecast. Cover tender plants tonight."

## Left to the builder

File names, alt text ("Rosie the radish"), exact header spacing, and small pixel fixes that keep her looking like the approved mockup.

## Done when

The favicon, header and chat show Rosie on soilmate.dev; the link preview shows SoilMate with Rosie; typecheck, lint, unit and e2e tests pass; Alisa has seen it live.

## Revisions (2026-12-07, Alisa's review)

- **Fewer Rosies.** The header logo is the plain "SoilMate" wordmark; the favicon stays the 16 px Rosie. Rosie appears in three places only: peeking over the example garden on the home page, the planner (a speech bubble per step, the thinking Rosie while generating), and the garden chat. She introduces herself once, in planner step 1.
- **Speech bubbles replace small descriptions.** `RosieSays` (Rosie at 64 px, floating gently, with a bubble) carries the planner's step copy; the old field descriptions are gone.
- **Home page.** The cover is a book cover: the headline "Collect a garden that fits your space and climate." in cream, no plate, no second wordmark. Albums moved to their own page (`/albums`), with "Download backup" in its heading row; restoring from a file was removed.
- **Brand colour.** Rosie's pink (#b83c5a) replaced brick red site-wide.
