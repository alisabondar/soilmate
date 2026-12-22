# Changelog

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
