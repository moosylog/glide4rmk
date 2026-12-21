# 0087. The view: what the screen shows, the only state a screen dispatches

**Status:** Accepted

**History:** Accepted; amends 0032 and 0085. Step S7, the last, of todo 74 (`docs/plans/reviewer-points.md`).

## Context

Four top-level state fields were the screen's own: `mode`, `uiLayer`, `selection` and `hoverLeds`. Beside them the dispatching guard allowed a list of screen actions by name (`select`, `mode`, `uiLayer`, `hoverLeds`) and a second list of status ones, so two screens still dispatched state that is not theirs: the side panel's busy message and the Bluetooth card's report.

## Decision

- **One group, `state.view`** (`model/workbench-state.ts`, `View`; changed through `withView`, `model/view-state.ts`): `mode`, `uiLayer`, `selection` and `hoverLeds`. Never drafted, never sent, outside the history.
- **`mode` and `uiLayer` become one action, `show`,** with the section and/or the layer on show. A new section clears the selection and the hover, as `mode` did.
- **The side panel's busy message and the Bluetooth card's report go through `io`:** `io.blockLayerDelete(message)` (`workbench/io-layers.ts`) and `io.loadBleStatus()` (`workbench/io-device.ts`).
- **The guard says it in one line:** a screen dispatches only `view` (`show`, `select`, `selectKeys`, `hoverLeds`). Every other action type is `io`'s (`IO_ACTIONS`, `src/architecture/dispatching.ts`; the table is typed over every action, so a new one must say which it is), and the baseline stays empty.
- **Tests** give `view: { uiLayer, selection }`; `testState` merges the view field by field.

## Alternatives

- Keep the screen's fields flat and list the allowed actions: the list and the state then say the same thing twice.
- Let a screen dispatch `busy` and `reported`: the next screen to want one would add to a list of exceptions; routing them through `io` leaves none.

## Consequences

- The state has eight top-level fields (`base`, `want`, `basedOn`, `history`, `notes`, `reports`, `link`, `view`) and twenty action kinds.
- A screen that needs the keyboard to say something asks `io`; nothing else in the state is its to change.

## Kept true by

`src/architecture/dispatching.test.ts`, `src/workbench/workbench.test.ts`
