# 0099. The board shows what the keyboard shows

**Status:** Accepted; amended by 0112, 0113

**History:** Amends ADR 0016 and 0068. Amended by ADR 0112: the board shows your changes and only the open tab's lights. Amended by ADR 0113: one list of tabs; no Keys | Lights switch.

## Context

No screen showed the whole result of the lights: the board drew stored key lights and built-in cells only, the key editor's tab added status lights, and none showed an effect, the background, brightness or "Lights off" (`docs/plans/rgb-ux.md` §1).

## Decision

- **A Keys | Lights switch on the board** (`Segmented`, beside the sun button). Keys is the board as before. Under Lights every key is drawn as the lit board draws it, coloured by `lightColors`: the effects from the firmware's own code (ADR 0098), everything above them from `compositeScenes`, then brightness.
- **The same canvas and the same handlers** (`ui/lighting/LitCanvas.tsx`): only the decoration changes, so Paint, Select, the key menu and moving keys work as they do. A press on a key also plays as a key press.
- **What it shows is the layer picked in the list, over the default layer.** A layer below the default one is shown as if it were the base.
- **An effect or brightness picked in the Lights panel plays on the board before it is applied**; the panel's button then writes it.
- **It reads what you want.** While that looks different from what the keyboard holds, "On the keyboard now" shows the other (`workbench/lights-shown.ts`). Not on a file.
- **Conditions are pretended only when asked**, with a button for each lock (where lights can follow a condition) and for each other one the lights in use ask about (`model/lighting/preview-conditions.ts`).
- **One line at most** says what the board cannot show: lights off, Custom without a program, a keyboard whose effect list differs from the app's, or that a file's effects are the app's.
- **The effect cards play** their effect, a typing one with made-up presses.
- An LED is drawn with its hue at full strength and its brightness as opacity, so a dim light stays visible.

## Alternatives

- A preview inside Layout properties: a second board beside the Keymap's, with its own selection.
- Keys coloured on the Keys view: legends and colours fight, and it would change a screen that works.

## Consequences

- The timing and the colours of a screen differ from LEDs; the switch's tooltip says so.
- The board redraws about 25 times a second while something moves, and only then.

## Kept true by

`src/ui/keymap/KeymapCenter.click.test.tsx`, `src/workbench/lights-shown.test.ts`, `src/model/lighting/led-positions.test.ts`.
