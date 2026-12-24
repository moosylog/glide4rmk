# Properties

## Purpose

The layout's name and keyboard, what it has beyond keys, and how much more fits. Lights are on the board ([lights.md](lights.md)).

## Parts

| Part | Files |
|---|---|
| Name, keyboard, Convert to the other board | `src/ui/properties/DetailsSection.tsx` |
| Key mapping: where each key goes when converting; edited, kept in this browser (`src/ui/board-mapping.ts`), used by Convert (`src/model/boards/transfer-edits.ts`) | `src/ui/properties/ConversionMapping.tsx` |
| Add-ons: only places the board's firmware drives, on a keyboard with pointing (ADR 0083). Built in is shown as fitted; a module is switched for this layout, one Undo step. With none offered there is no section, and the layout keeps its modules (ADR 0028) | `src/ui/properties/AddOnsSection.tsx`, `src/model/boards/add-ons.ts` |
| Key groups (ADR 0057) | `src/ui/properties/KeyGroupsSection.tsx` |

## The window

One window (`src/ui/properties/LayoutProperties.tsx`, `PropertiesNav.tsx`), opened by the sliders beside the layout's name. Tabs under two headings (`src/workbench/properties-tabs.ts`): Layout (Details, Room, Timings, RGB Studio) and, with a keyboard attached, Keyboard (Insights). On a phone the tabs wrap under their heading. Esc and a click outside close it, except during a key test, a firmware install or a reset (`useHoldOpen`, `store.ts`); Timings not yet saved are asked about first.

## Room

| Part | Files |
|---|---|
| Which tables there are, how full, the order | `src/model/room.ts`, `src/workbench/room.ts` |
| The tab, and Show | `src/ui/properties/RoomSection.tsx` |
| The line where something is made | `src/ui/RoomWarning.tsx` |

- A row only for a table the keyboard has, counted from what you want (unsent changes included). Light rules and tap timings only when nearly full.
- "Check these": nearly full (80%, as for lights), fullest first. "Plenty of room": up to three used rows, the rest folded. Show goes to where a row is changed, on nearly full rows and rows with unused behaviors.
- Combos, macros, tap patterns and Modifier Swap say "Almost full" or "Full" where they are made; Create is off when full. The hold-keys picker says when a hand does not fit.
- A file, or a new layout, says whose limits it is held to: "These are the limits your keyboard last reported." or "These are the limits of the standard software for this keyboard." (ADR 0123).

## Tests

`src/ui/properties/AddOnsSection.test.tsx` `src/model/room.test.ts`, `src/ui/properties/RoomSection.click.test.tsx`
