# Lights

## Purpose

Everything about light, in the panel under the board (ADR 0099, 0100): the one Lights switch and brightness at the left, and the tabs Effects, Colors and Status (RMK voice: Effects, Per key, Indicators), under the Lights heading in the one list with the key tabs (ADR 0113). A click on one of those tabs, RGB Studio's Put and "What do you want to do?" open it.

## Diagram

```
+----------------+------------------+------------------+
| (chosen key,   | On press         |                  |
|  its settings) |  Key …           |                  |
| -------------- | Lights           |                  |
| Whole keyboard |  Effects         | (the chosen tab) |
| Lights    (on) |  Colors          |                  |
| Brightness --- |  Status          |                  |
|                | App only         |                  |
|                |  Appearance      |                  |
+----------------+------------------+------------------+
```

## Parts

| Part | Files |
|---|---|
| Which editor is under the board | `src/ui/BoardEditor.tsx`, `src/ui/lighting/useLightsBoard.ts` |
| The panel and its tabs; opening it at one of them | `src/ui/lighting/LightsEditor.tsx`, `openLights.ts` |
| Lights and brightness | `src/ui/lighting/LightsPanel.tsx`, `Slider.tsx` |
| **Effects**: the effect cards; the second effect (closed until opened), RGB Studio, the background. The switch, palette, speed and settings at the left, or above the cards where the panel is stacked ([rgb-effects.md](rgb-effects.md)) | `LightsEffectsTab.tsx`, `EffectControls.tsx` |
| **Colors**: the clicked key's colour, Paint and Select; under it the shared room and how layers light; a layer's own Copy and Clear are in its ⋮ menu ([rgb-layer-lights.md](rgb-layer-lights.md)) | `LightsKeyTab.tsx` |
| **Status**: a card per status light for the layer shown; the light being edited in the left column; the rest under Advanced ([rgb-status-lights.md](rgb-status-lights.md)) | `LightsStatusTab.tsx`, `status/` |
| Keys chosen on Colors and giving them a light | `src/ui/lighting/useLightChoice.ts` |
| Turning the effect and the background off ("Why is this key lit?") | `src/ui/lighting/useLightActions.ts` |

## Where you are, and the way back

- On Effects a click (or Enter) on a key presses it: the running effects that answer typing play it, and the tab stays. No key is chosen there.
- On Colors and Status a click on a key chooses it: the panel's left column names it and its layer, the board outlines it, and another click (or an arrow key) moves to another. A choice is stored as it is made, so moving loses nothing.
- **The left column**: Lights and Brightness are under a "Whole keyboard" label on every tab. A chosen key (Colors, Status) comes before them: its heading, on Status the light being edited, and the way back, then a line. With no key chosen they are first.
- **Back to the whole keyboard**: the "← Whole keyboard" button, the ×, Escape (`src/ui/shared/useEscape.ts`) and a click on the empty board. Each drops the selection, ends Paint and Select and shows Effects. While Paint is on, a click on the empty board drops only the selection: Paint and the tab stay. A drag there moves the board and paints nothing.
- With a light tab open the board shows no key hover card: it is about what keys do.
- While an effect runs, a line above the board says screen colors and timing differ a little from the keyboard's lights. "Click a key to press it" joins it on Effects only.
- On Effects the effects' settings are in the left column, under Lights and Brightness ([rgb-effects.md](rgb-effects.md), ADR 0120).

## Widths

Buttons take the width of their content. The open tab is one column of at most 48rem, and the Lights switch and brightness one of 24rem, so no switch or list row runs across a wide window.

## Narrow screens

- Below the `lg` width the panel goes under the board and the page scrolls (`src/ui/Workbench.tsx`), so the panel never covers the board; the key and combo editors do the same ([keymap.md](keymap.md)).
- On a phone the switch and brightness share one row with less room round them, so every row of tabs shows at 390 × 844 (ADR 0113).
- The help line takes its own row of the canvas, and the board fits what is left (`topTakesRoom`, `src/ui/shared/canvas/BoardWell.tsx`), so no button sits on a key.
- Where the panel is stacked (below `lg`, or the editor beside the board) the effects' settings are above the cards, not over the tabs.

## States

- **Offered** on a keyboard or file with any lighting, with LEDs or without.
- **The effect cards** play with the palette and speed picked, at once, stored or not.
- **Keycaps: Dark caps | Light caps** (beside the board while a light tab is open) picks the keycaps the board is drawn with, dark unless changed; kept in the browser.
- Brightness and speed read as percentages; a strip beside the palette's name shows its colors (`PaletteStrip.tsx`).
- **On the board** (Status): every status light set on the layer is lit, in its on color (a battery light: the color above its level).
- **Saving**: there is no Apply. A pick is stored at once, a slider when it is let go (`Slider.tsx`): in Draft it waits for Send, in Live it goes to the keyboard (ADR 0103).
- **Off** keeps a key unlit; **No color** takes the key's light away, so the effect shows through (each says so on hover). The key menu's struck-through swatch is Off.
- **Off is off**: with Lights off the board lights nothing, with the effects off no effect plays on the board or on the effect cards, at once and whatever is clicked after.
- **Paint** is for colors: a brush ends on Status, where lights are set by their cards.
- **The other half** says here when it is behind (ADR 0064).

## Tests

`src/ui/lighting/LightsEditor.click.test.tsx`, `LightsEffects.test.tsx`, `LightsStatusTab.test.tsx`, `src/ui/every-light-removed.click.test.tsx` (every source removed from the panel, on the simulated Glove80 and the Go60). The phone layout: `tests/e2e/smoke.spec.ts`.
