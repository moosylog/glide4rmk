# 0094. A key's colour, label and picture are a layout note

**Status:** Accepted

**History:** Amended: all five of GLIDE's fields are kept, and the tab is GLIDE's (ADR 0122). Builds on ADR 0028 (what a layout keeps beside the keys), ADR 0057 (key groups, the same kind of note) and ADR 0014 (key faces); takes GLIDE's Appearance tab (`moosylog/glide-src`: `dev/ui/appearanceTab.jsx`), not its code.

## Context

GLIDE gives a key a colour, a label and a picture and writes them into a MoErgo JSON layout as each binding's `decoration` (`{ background, color, icon, label, description }`). The converter does not carry them, so an imported GLIDE layout lost every one, with a note saying so. The keyboard stores none of it.

## Decision

- **A decoration is a layout note,** `state.notes.decorations`, beside the labels, the modules and the key groups (`model/decorations.ts`). A key is named by its layer and matrix offset, `"<layer>.<offset>"`, as the image names it. One Undo step each (`io.decorate` from the tab and Paint), nothing sent to the keyboard, not in the draft.
- **A file keeps them where GLIDE does.** MoErgo JSON: each binding's `decoration`, read and written on the file's text after the converter (`config/decorations.ts`), the binding's place in the layer turned into a matrix offset by the board's logical key order (`model/boards/binding-order.ts`; tested against a real Glove80 and a real Go60 file). TOML has no such field: one comment line before the first table, `# decorations = "<json>"`, as the other notes (`config/file-notes.ts`). A file brings them when it opens or is imported; a connected keyboard's are kept in this browser by serial (`NotesKeeper`).
- **A layer rewrite takes them along.** A commit with a `layerOrder` (move, delete, paste of layers, a Flow that does them) remaps the notes in the same step (`followLayers`), so Undo puts them back with the layers.
- **A conversion to the other board leaves them behind,** with a note saying how many keys lost one: the keys move by the transfer map, and a decoration belongs to a place on its own board.
- **The canvas draws them** from the keymap screen's `decorFor`: the background as the cap's fill (a light's colour in the lit view or under a scene still wins); the legend and picture in the key's own text colour, or else the ink that reads on the background (`inkOn`); the label in place of the legend; a picture only when its name is one of the key faces' own (`ui/keyface/keyIconData.ts`). Others are kept in the file and not drawn.
- **Appearance is a tab of the key editor** (`ui/keymap/KeyAppearance.tsx`), laid out and worded as GLIDE's: Shown/Hidden and Paint, then Background, Color (the one color field, ADR 0122), Icon, Label and Description. A change goes to every selected key. Paint ends with its tab; a stroke is one Undo step. Selecting another key keeps the tab.

## Alternatives

- Keep them in the browser only: a layout file passed on, or opened elsewhere, would lose them, and GLIDE's file already has the place for them.
- Carry them through the converter: the converter's image has no place for them (ADR 0033 patches it only where the keyboard needs it).

## Consequences

- A GLIDE layout's colours and labels survive an import and a save; GLIDE's `fa-…` picture names survive too, and ADR 0095 draws them all.
- A Flow sets decorations through the `set_key_decorations` operation (`auto-decorate`, `magic-key-style`): the operation result carries the decorations as it carries the labels, so the run is one commit and one Undo step. A Flow cannot read the decorations a key has.

## Kept true by

`src/model/decorations.test.ts`, `src/config/decorations.test.ts`, `src/workbench/decorations.test.ts`, `src/ui/keymap/KeyAppearance.click.test.tsx`
