# 0096. A layer prints and saves as a picture

**Status:** Accepted

**History:** Accepted. Builds on ADR 0094 (a key's colour, label and picture are a layout note) and ADR 0095 (GLIDE's pictures are drawn); takes the idea of GLIDE's print sheet (`moosylog/glide-src`: `dev/ui/printSheet.jsx`, `dev/core/print/`), not its code or its options.

## Context

A cheat sheet per layer was missing: the keymap screen can be seen but not put on paper or sent as a picture, and what GLIDE gave the keys (colour, label, picture) lived only in `decorFor`, inside the keymap screen.

## Decision

- **One look for a key.** `keyLook` (`ui/keyface/keyLook.ts`, pure, tested) decides a key's face, its given label and picture, and its colour with the ink that reads on it. The keymap screen's `decorFor` adds its own state around it (selection, lights, drag); the sheet is `keyLook` alone.
- **A sheet is the real canvas.** `LayerSheet` draws the layer's name over `KeyboardCanvas` (not interactive), so print and picture show the keys, the board's geometry and the faces exactly as the screen does; nothing is copied.
- **Both start from Save's menu,** "This layer": Print… and Save as a picture (PNG). The sheet is drawn in `PrintHost`, in a light theme whatever the app wears (the root theme is switched while the page is made or printed, then given back). Print hands the page to the browser (`window.print`, which also saves a PDF; `index.css` shows only the sheet on paper, landscape). The picture is the sheet's SVG with every CSS variable written in (`resolveCssVars`, `ui/print/picture.ts`), drawn on a canvas under the layer's name and downloaded as `<layer>.png`, 2000 px wide.
- **One layer at a time.** The layer shown. Several layers per page, paper size, combos and a symbol key (GLIDE's options) are not here.

## Alternatives

- Draw a second, hand-written SVG for the sheet: two drawings of a key to keep alike.
- Rasterise the page with a library: a new dependency for what the canvas, an `Image` and `toBlob` do.

## Consequences

- A change to how keys are drawn changes the print and the picture with it.
- The picture is made in the browser from the page's own drawing; a failure shows a toast pointing to Print and "Save as PDF".

## Kept true by

`src/ui/shared/keyface/keyLook.test.ts`, `src/ui/print/picture.test.ts`, `src/ui/print/print-layer.click.test.tsx`
