# 0084. A layout file opens with the keyboard's layer slots

**Status:** Accepted

## Context

A layout file lists the layers in use. The offline board took that count as the keyboard's layer slots, so a file had no room for another layer: a new Glove80 layout (three layers) refused Add layer and every Flow that adds one, though the keyboard it is for has 16.

## Decision

- The offline board has the layer slots of the board's RMK build (`build.layers` in its profile), or the file's count if that is higher. The slots the file does not list are unused and are transparent.
- Saving leaves unused slots after the last used one out, as an export from a keyboard does (`config/transfer.ts`), so an untouched file saves as before.
- What asks which layers exist asks the layers in use (`layersInUse`, `layerCountOf` in `workbench/wanted.ts`), not the slot count: the Usage report's "does not exist" warning and the Magic layer search. A key that points at a free slot is a broken reference: the reference graph takes the layers in use as the layers that exist (`GraphSource.layersInUse`), so Guard stops a change that adds one and Usage and the key reports say the layer does not exist. The layout check builds its graph the same way, so a key that turns on a free slot past the layers in use is one finding, the broken reference (an error), and not also the vacant-layer warning; the vacant-layer rule (`key-vacant-layer`) is left for a free slot between used layers, which does exist. A combo limited only to free slots still judges against the slots the file has. `describe` gives `max_layers` as the slot count and `layers` as the layers in use.

## Consequences

- Add layer, pasted layers and Flows work on a file as on the keyboard.
- What counts the slots (a combo's layer list, a rule's layer choices) shows 16 on a file, as it does on a keyboard.
- A layer count changed in moergo-rmk's `keyboard.toml` changes the profile too.
