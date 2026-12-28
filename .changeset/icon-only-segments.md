---
"@soilmate/ui": minor
---

- **SegmentedControl:** `iconOnly` shows icons without their labels. Screen readers still read the labels, and they show on hover. Night garden's switch needed it.
- **Tokens:** `--sm-slider`, for a slider's handle. It shared `--sm-garden`, which also sits behind light text, so no dark theme could have made both easy to see.
- **Tokens:** `--sm-locked`, for a step that can't be opened yet. It was a mix of two other colors, which at night came out the same as the open page.
