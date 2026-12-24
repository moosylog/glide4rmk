# Layout properties: Details

## Purpose

The layout's name and keyboard, what it has beyond keys, and what it can hold. Lights are on the board ([lights.md](lights.md)).

## Parts

| Part | Files |
|---|---|
| Name, keyboard, Convert to the other board, what the keyboard holds | `src/ui/properties/DetailsSection.tsx` |
| Key mapping: where each key goes when converting; edited, kept in this browser (`src/ui/board-mapping.ts`), used by Convert (`src/model/boards/transfer-edits.ts`) | `src/ui/properties/ConversionMapping.tsx` |
| Add-ons: only places the board's firmware drives, on a keyboard with pointing (ADR 0083). Built in is shown as fitted; a module is switched for this layout, one Undo step. With none offered there is no section, and the layout keeps its modules (ADR 0028) | `src/ui/properties/AddOnsSection.tsx`, `src/model/boards/add-ons.ts` |
| Key groups (ADR 0057) | `src/ui/properties/KeyGroupsSection.tsx` |

A file, or a new layout, says whose limits it is held to: "These are the limits your keyboard last reported." or "These are the limits of the standard software for this keyboard." (ADR 0123).

## Tests

`src/ui/properties/AddOnsSection.test.tsx`
