# Changelog

## 1.1.0 (2026-12-28)

### Minor Changes

- **Night garden:** a dark theme. Put `data-theme="night"` on `<html>`, or on any element with a background of its own. It only changes what the tokens point at. Paper always prints in Day, and `data-surface="day"` keeps its colors at night.
- **SegmentedControl:** `iconOnly` shows icons without their labels. Screen readers still read the labels, and they show on hover. Night garden's switch needed it.
- **TopBar:** items sit closer together, so a bar with a theme switch still fits on one row.
- **Tokens:** two new names, for colors that a dark theme couldn't change on their own:

  - `--sm-slider`: a slider's handle. It shared `--sm-garden`, which also sits behind light text.
  - `--sm-locked`: a step that can't be opened yet. It was a mix of two other colors, which at night came out the same as the open page.

## 1.0.0 (2026-12-28)

### Major Changes

- The first stable version. SoilMate runs entirely on it. From here, removing or renaming an option takes a major version, after at least one minor version with both.

### Minor Changes

- **Tokens:** six new names, each for a job that shared another token's name. Every color looks the same as before, but a dark theme can now change them one at a time:

  - `--sm-on-cloth`: text on the green cloth
  - `--sm-line`: borders and outlines
  - `--sm-on-highlight`: text on gold
  - `--sm-solid`: solid green, such as the chosen option
  - `--sm-accent-red`: small red text
  - `--sm-ruled`: the lines on notebook paper

  `data-surface="day"` now sets its own text color too, so what's inside stays readable in any theme.

## 0.3.0 (2026-12-24)

What the app needed as its pages moved over.

- **Tabs:** they always stay on one row. Long names wrap inside their own tab, where a second row used to separate the open tab from its panel.
- **Tabs.Static:** a panel with a tab-shaped title, for when there's nothing to switch to.
- **SegmentedControl:** an option can have a `title` that explains it.
- **SpeechBubble:** no tail in high-contrast mode, where it was a solid block. Lines can be up to 76 characters wide instead of 48.
- **TopBar:** keeps the space between a link's words and a count after them.
- **Tokens:** four more shadows (`box`, `page`, `rest`, `selected`), and black-on-white values for print. `--sm-text-9` grows from 2.4rem to 2.45rem.
- **Layers:** a `base` layer now comes first, for the app's page reset. Every stylesheet names the order itself, so it no longer matters which one loads first. The `legacy` layer is gone: the app has no old styles left.
- **Button:** a crowded row no longer squeezes the button until a word splits in two.

## 0.2.0 (2026-12-22)

The first components. The app doesn't use them yet.

- **Button:** five variants (`primary`, `secondary`, `ghost`, `quiet`, `text`) and three tones (`default`, `gold`, `danger`). Can render as a link with `asChild`.
- **IconButton:** a round button with an icon and a spoken label.
- **Field, FieldGroup, Input, Textarea:** a label, hint and error, all tied to their control (or group of controls) for screen readers.
- **Select, Checkbox:** built on Radix.
- **SegmentedControl:** one choice from two or three short options.
- **Tabs:** arrow keys, Home and End. Every panel prints. Tabs that don't fit wrap, or scroll if asked.
- **Card:** `sheet`, `box` and `item`.
- **Chip:** a small suggestion, or a toggle.
- **Toast, ToastList:** the look of a toast, and the region that announces it.
- **Progress:** a bar that brings odd values into range.
- **SpeechBubble:** a bubble that points at an avatar.
- **TopBar:** slots for the home link, badge, links, theme switch and main action.
- **Tokens:** seven colors for hover, selected, track, placeholder and the focus ring on garden green, plus `--sm-font` and `--sm-font-adjust`. The motion tokens become 0 when someone has reduced motion on.

## 0.1.0 (2026-12-22)

- Color, type, spacing, radius, border, shadow, layer and motion tokens.
