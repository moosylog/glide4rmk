# Properties

## Purpose

The layout's name and keyboard, what it has beyond keys, how much more fits, and the attached keyboard itself. Lights are on the board ([lights.md](lights.md)).

## Parts

| Part | Files |
|---|---|
| Name, keyboard, Convert to the other board | `src/ui/properties/DetailsSection.tsx` |
| Key mapping: where each key goes when converting; edited, kept in this browser (`src/ui/shared/board-mapping.ts`), used by Convert (`src/model/boards/transfer-edits.ts`) | `src/ui/properties/ConversionMapping.tsx` |
| Add-ons: only places the board's firmware drives, on a keyboard with pointing (ADR 0083). Built in is shown as fitted; a module is switched for this layout, one Undo step. With none offered there is no section, and the layout keeps its modules (ADR 0028) | `src/ui/properties/AddOnsSection.tsx`, `src/model/boards/add-ons.ts` |
| Key groups (ADR 0057) | `src/ui/properties/KeyGroupsSection.tsx` |

## The window

One window (`src/ui/properties/LayoutProperties.tsx`, `PropertiesNav.tsx`), opened by the sliders beside the layout's name (Properties in a phone's ⋮ menu); it is the one way to the keyboard's own settings (ADR 0126). Tabs under two headings (`src/workbench/properties-tabs.ts`): Layout (Details, Room, Timings, RGB Studio) and, with a keyboard attached, Keyboard (This keyboard, Test keys). On a phone the tabs wrap under their heading. Esc and a click outside close it, except during a key test, a firmware install or a reset (`useHoldOpen`, `store.ts`); Timings not yet saved are asked about first.

## Room

| Part | Files |
|---|---|
| Which tables there are, how full, the order | `src/model/room.ts`, `src/workbench/room.ts` |
| The tab, and Show | `src/ui/properties/RoomSection.tsx` |
| The line where something is made | `src/ui/shared/RoomWarning.tsx` |

- A row only for a table the keyboard has, counted from what you want (unsent changes included). Light rules and tap timings only when nearly full.
- "Check these": nearly full (80%, as for lights), fullest first. "Plenty of room": up to three used rows, the rest folded. Show goes to where a row is changed, on nearly full rows and rows with unused behaviors.
- Combos, macros, tap patterns and Modifier Swap say "Almost full" or "Full" where they are made; Create is off when full. The hold-keys picker says when a hand does not fit.
- A file, or a new layout, says whose limits it is held to: "These are the limits your keyboard last reported." or "These are the limits of the standard software for this keyboard." (ADR 0123).

## This keyboard

"Changes here happen right away." (ADR 0056). A card only for what the keyboard has; folds draw, and read the keyboard, once opened.

| Part | Files |
|---|---|
| The tab | `src/ui/properties/ThisKeyboardSection.tsx`, `Fold.tsx` |
| Battery of each part that reports one | `src/ui/device/BatteryCard.tsx` |
| Firmware, where a firmware channel is offered: one button, "Download…" in the browser, install in the desktop app | `src/ui/device/FirmwareUpdateCard.tsx` |
| Bluetooth profiles from 1; Forget and Forget all in the ⋮ menu, asked first; Follow the cable | `src/ui/device/BleCard.tsx` |
| Folded: About (identity, versions); Advanced (split link speed, connection log, how the lights behave, lighting summary); Reset and flashing (wipe only where the keyboard has storage) | `src/ui/device/` |

## Test keys

| Part | Files |
|---|---|
| The key tester, drawn from the layout the keyboard reports. While testing, key presses do nothing in the app. On a phone only the picture scrolls sideways | `src/ui/properties/TestKeysSection.tsx`, `src/ui/device/MatrixTester.tsx` |
| Folded "What the keyboard is doing now": keys and lights as they should be now, the layers that are on, what the computer reports | `src/ui/live/LiveMode.tsx` |

## Tests

`src/ui/properties/AddOnsSection.test.tsx` `src/model/room.test.ts`, `src/ui/properties/RoomSection.click.test.tsx` `src/ui/properties/PropertiesWindow.click.test.tsx` `src/ui/properties/ThisKeyboardSection.click.test.tsx` `src/ui/properties/TestKeysSection.click.test.tsx` `src/ui/live/LiveMode.test.tsx`
