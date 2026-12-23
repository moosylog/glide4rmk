# 0115. Key details in GLIDE's words

**Status:** Accepted

## Context

GLIDE is the standard for Key details (ADR 0041), and GLIDE4RMK's Friendly view differed from it in layout, words and content. RMK also has things GLIDE's ZMK has no words for, and the owner chose those words.

## Decision

This replaces ADR 0041's wording of the Friendly view and its window's layout; its report, three views and what is copied stand.

- **GLIDE's report** (`ui/keymap/keyFriendly.ts`, `keyParts.ts`): "Layer · key — what it does", or the behavior's name, description and parts; then On the key, Combos, Reached from and Notes (at most six in a list, empty sections left out) and a footer with the app's build and the keyboard. It is plain English in both voices, as GLIDE's Friendly tab is.
- **The Behavior line** of a tap-hold is its timing profile's name; on default timing Mod-tap, Layer-tap or Tap-hold.
- **A double tap made by a fork** (TailorKey's shiftdance) reads as the key editor's slots: when held, when tapped, when pressed twice.
- **Other forks** read as GLIDE's mod-morph, "normally" and "with Shift held", extended to RMK's other tests: "with Caps Lock on", "with left click held", ", unless Ctrl is held".
- **Tap patterns** spell their steps: "1 tap", "2 taps", "hold", "tap then hold".
- **RMK's own keys** follow GLIDE's style: "set default layer X", "layer while held X with Ctrl", "Bluetooth clear all profiles", "output OutputUsb", "RGB RgbSpi".
- **Kept beyond GLIDE:** the key's light as a line in On the key, and combos that turn the layer on in Reached from, by name.
- **Not in RMK's layouts:** a key's text color and note, so those lines never appear.

- **GLIDE's window** (`ui/details/DetailsDialog.tsx`, shared by key, layer, combo and behavior details): the header with the view switch, one reading area of a fixed height, "Show Markdown", and Copy that reads "Copied". A key's header is its picture, its place and "Key LH C5R3"; a thumb reads "Left hand · thumb key 4".

## Alternatives

- Keep GLIDE4RMK's sections ("Uses", "Activated by") and RMK's terms: two reports for one job, and support reads them side by side.

## Consequences

- The build's commit is written into the app (`vite.config.ts`, `__APP_BUILD__`).
- The Friendly view is Markdown, formatted by `ui/details/Markdown.tsx`.

## Kept true by

`src/ui/keymap/keyParts.test.ts`, `src/ui/keymap/KeyDetails.click.test.tsx`, `src/workbench/key-report.test.ts`
