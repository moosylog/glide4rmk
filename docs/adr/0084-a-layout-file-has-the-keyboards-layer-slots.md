# 0084. A layout file opens with the keyboard's layer slots

**Status:** Accepted

## Context

A layout file lists the layers in use. The offline board took that count as the keyboard's layer slots, so a file had no room for another layer: a new Glove80 layout (three layers) refused Add layer and every Flow that adds one, though the keyboard it is for has 16.

## Decision

- The offline board has the layer slots of the board's RMK build (`build.layers` in its profile), or the file's count if that is higher. The slots the file does not list are unused and are transparent.
- Saving leaves unused slots after the last used one out, as an export from a keyboard does (`config/transfer.ts`), so an untouched file saves as before.

## Consequences

- Add layer, pasted layers and Flows work on a file as on the keyboard.
- What counts the slots (a combo's layer list, a rule's layer choices) shows 16 on a file, as it does on a keyboard.
- A layer count changed in moergo-rmk's `keyboard.toml` changes the profile too.
