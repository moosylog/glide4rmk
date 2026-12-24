# 0122. One color field, and two color palettes

**Status:** Accepted

## Context

Keys on screen (Appearance) and LEDs (Lights Colors, Lights Status, the key menu) each picked colors, with their own swatches and their own lists of the colors already used. GLIDE has one color field everywhere.

## Decision

- **One field** (`ui/color/ColorChoice.tsx`): none, presets (given by the caller), your colors, change one everywhere, picker and hex. It works on hex strings; light code converts at its edge. The key menu uses its compact swatches.
- **Used colors are model functions** (`model/color-palette.ts`): one interface (used, usage, recolor) and two palettes, `key` (Background, Color) and `light` (LEDs and status lights). The lists are never mixed, and no component computes them.
- Light colors keep the LED presets; key colors take GLIDE's presets, and may be `#rrggbbaa`.

## Alternatives

- One list for keys and LEDs: screen colors and LED colors are chosen for different reasons, and recoloring one would change the other.

## Consequences

- The theme editor and the effect option colors keep their own inputs.

## Kept true by

`src/model/color-palette.test.ts`, `src/ui/lighting/KeyMenuLight.test.tsx`, `src/ui/keymap/KeyAppearance.click.test.tsx`.
