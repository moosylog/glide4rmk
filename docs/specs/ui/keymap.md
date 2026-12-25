# Keymap

## Purpose

The main screen: the keyboard drawn as it is, one layer at a time, where a key is chosen, moved, copied and edited. Nothing here writes to the keyboard itself; every change goes through `io` and the mode decides when it is sent (ADR 0008, 0010).

## Diagram

```
+------------------------------------------------------------------------------+
| TOP BAR  name [props]  Open▾ Save▾  Undo Redo  …  [Draft▾] [Review & send 3] |
+----------------+-------------------------------------------------------------+
| SIDE PANEL     |  Layer heading                        [ pill / clip bar ]   |
| Layers|Combos  |     +-----------------+     +-----------------+             |
| Behavior       |     |  left half      |     |  right half     |  hover card |
| Library >      |     +-----------------+     +-----------------+             |
|                +-------------------------------------------------------------+
|                | KEY EDITOR  key + slots | Key        | Layer        |        |
|                |  On Tap / On Hold / …   | Effects | Appearance     | …       |
+----------------+-------------------------------------------------------------+
```

With Settings → Key editor on Side, the editor is a column beside the keyboard.

## Parts

| Part | Files |
|---|---|
| Keyboard, layer heading, drag-to-move, key menu, hover card | `src/ui/keymap/KeymapCenter.tsx`, `src/ui/shared/KeyboardCanvas.tsx`, `src/ui/shared/canvas/`, `src/ui/keymap/KeyHoverCard.tsx` |
| Who takes a press on the canvas first, and what a feature adds to it (ADR 0125) | `src/ui/keymap/canvasPresses.ts`, `canvasParts.ts`, `src/ui/shared/canvas/part.ts`; the parts: `src/ui/lighting/useLightsOnCanvas.tsx` (with `useCanvasLights.ts`), `src/ui/clipboard/useClipboardOnCanvas.tsx`, `src/ui/pointing/usePadsOnCanvas.tsx`, `src/ui/keymap/useAppearanceOnCanvas.ts`, `src/ui/behaviors/useBehaviorsOnCanvas.ts` |
| Pill over the canvas (a move under way, a paste refused; on a touch screen the how-to hint, in a row of its own so it covers no key) | `src/ui/keymap/CanvasPill.tsx`, `canvasHint.ts` |
| With a light tab open (ADR 0099, 0113) the board shows your changes, sent or not, on the layer picked in the list, and only the open tab's lights (ADR 0112): Effects the effects and background; Colors the key colors, "No color" keys unlit; Status the status lights, every one set on the layer lit in its on color (a battery light: the color above its level). On both each light blinks or breathes with its own timing, not in phase with the keyboard, and a timing number shows as it is typed. Brightness and "Lights off" apply to all three; the key tabs show no lights. Above the board at most one line says what the screen cannot show | `src/ui/lighting/LitCanvas.tsx`, `useBoardLights.ts`, `LightsBar.tsx`, `src/workbench/lights-shown.ts`, `led-positions.ts` |
| Clipboard bar (what is copied, Copy and Paste, the keys a paste would overwrite outlined; on a phone two rows, above the keys) | `src/ui/clipboard/ClipboardBar.tsx`, `clip-bar` |
| Selecting keys (click, ⌘/Ctrl, Shift, mouse and touch drag; a drag with Paint follows the pointer the same way), arrow keys | `src/ui/keymap/useKeySelection.ts`, `useArrowKeys.ts`, `src/model/key-selection.ts` |
| Key editor: the key, its behavior line, slots; one list of tabs in three headed groups (ADR 0113; names here in the Friendly voice): On press (Key, Layer, Actions), Lights (Effects, Colors, Status) and App only (Appearance, "Decorations" in RMK wording: a key's background and text colour, picture, label and description, kept in the layout file, ADR 0094, 0095, 0122, `KeyAppearance.tsx`) | `src/ui/shared/EditorPanel.tsx`, `TabColumn.tsx` (▲ ▼ where the tabs do not fit), `editorTabs.ts`, `appearanceIcons.tsx`, `src/ui/keymap/KeyEditor.tsx`, `KeyBehavior.tsx`, `PickKey.tsx`, `SwitchLayer.tsx`, `OtherBehaviors.tsx`, `KeyAppearance.tsx`, `AppearanceText.tsx`, `IconPicker.tsx`, `appearanceStore.ts`, `useKeyColors.ts`, `src/ui/shared/color/ColorChoice.tsx`, `src/ui/shared/keyface/pictures.ts`, `src/model/decorations.ts`, `src/model/key-address.ts`, `src/model/layer-kinds.ts`, `src/model/action-catalog.ts` |
| Lights panel, under the board while a light tab is open (ADR 0099, 0113): the key editor's shape and tabs, Lights and brightness at the left ([lights.md](lights.md)). A pick is stored at once; what a dragged slider shows plays on the board before it is let go | `src/ui/BoardEditor.tsx`, `src/ui/lighting/LightsEditor.tsx`, `LightsEffectsTab.tsx`, `LightsKeyTab.tsx`, `LightsStatusTab.tsx`, `Slider.tsx`, `useLightsBoard.ts`, `PaintTools.tsx`, `useLightChoice.ts`, `src/ui/properties/EffectParts.tsx` |
| Why is this key lit? (the Colors tab, one line with its action) | `src/ui/lighting/WhyLit.tsx`, `src/model/lighting/compositor.ts` (`keySources`), `src/ui/lighting/useLightActions.ts` |
| Key, layer and combo details windows (Friendly, RMK, JSON) | `src/ui/keymap/KeyDetails.tsx`, `KeyDetailsHeader.tsx`, `src/ui/details/DetailsDialog.tsx`, `src/ui/details/RowDetails.tsx`, `key-details`, `layer-details`, `combo-details` |
| Read-only code dock beside the canvas (open layer's TOML entry, or Rynk notation on boards without layout files; Copy and resizable pane) | `src/ui/keymap/CodeDock.tsx`, `src/ui/keymap/codeDockStore.ts`, `src/workbench/key-report-file.ts`, `src/config/toml-fragment.ts` |
| Touchpads on the canvas and their window ([touchpads.md](touchpads.md)) | `src/ui/pointing/` |
| Key → Mouse → Speed while held. Searching for touchpad, trackpad or trackball speed finds the same three MouseAccel keys. Keycaps show ¼×, ½× and 2×. | `src/ui/keymap/pickKey.ts`, `src/ui/shared/labels.ts` |
| Combo focus (a combo edited on the board) | `src/ui/keymap/ComboFocusCanvas.tsx`, `ComboEditor.tsx`, `combo-focus` |

## Narrow screens

- Below the `lg` width the editor (keys, lights or a combo) goes under the board and the page scrolls (`src/ui/Workbench.tsx`), so it never covers the board or squeezes the selected key's heading away. The canvas then has a set height (`KeymapCenter.tsx`, `ComboFocusCanvas.tsx`): the drawing needs one.
- The Focus Mode bar of a combo takes its own row of the canvas (`topTakesRoom`, `src/ui/shared/canvas/BoardWell.tsx`), so it covers no key.
- The top bar (`src/ui/TopBar.tsx`) wraps onto a second row from the `sm` width up when it does not fit, so no button is cut off; on a phone (`usePhone`) it keeps Undo and Save beside the connection chip, and one ⋮ menu holds the rest: "What do you want to do?" first, then Redo, the screens, Guard, Flows, Properties, Settings, Close, Open and the ways to save (`PhoneTools.tsx`). Where the editor is under the board and the window is at least 700 px tall, the board stays put while the page scrolls. In order: the app, the layout's name and Properties, Open, Save, Undo and Redo, "What do you want to do?", then the open space, the connection, Review & send, Settings, Guard, Flows and, for a file, Close. From 1280 px it is one row and the app is its name, GLIDE4RMK; below, its icon: never both. What is before the open space does not move when Review & send appears, so the layout's name is cut off at a set width. The word "Guard" shows from 1280 px, its icon always. The active layer is marked in the layer list only; the battery is in the connection chip's menu.

## States

- **By keyboard:** the board is one Tab stop and the arrows move between keys (ADR 0107).
- **One key selected:** the editor shows it. **Several selected:** the editor edits the last; only a light's choice reaches all.
- **A move under way:** the pill says so (a key picked up with Space: what Space and Escape do next, and on Effects, where no key moves, Escape only); Escape works wherever the focus is, except in a text field, a menu or a window, and does nothing else; changing the layer cancels it.
- **Something on the clipboard:** the bar takes the hint's place.
- **Lights:** the Keys view shows none and sets none (ADR 0102): the board's Lights switch is the way.
- **A layer on paper or as a picture:** Save's menu, "This layer": Print… (the browser's print dialog, a PDF too) and Save as a picture (PNG); the sheet is the layer's name over the canvas drawn as the screen draws it, in a light theme (ADR 0096; `src/ui/print/`, `src/ui/shared/keyface/keyLook.ts`).
- **A key with an appearance:** its background is the cap (a light's colour over it still wins), its label the legend, its picture the face when it is one of GLIDE's, in its text colour; none of it is sent to the keyboard (`KeyAppearance.click.test.tsx`).
- **The Appearance tab** is GLIDE's. It changes looks only: under the key's heading and behavior line, one read-only line says what the key does, in the voice shown, in place of the slot rows, their add and delete buttons and the timing editor (`KeySummary.tsx`). It stays open with no key selected and when another key is chosen. With several keys a change goes to all of them. Label (30) and Description (250) are saved on Enter or when left. Hidden takes colours, pictures and labels off the keyboard view only. Paint gives every key clicked or dragged over the Background and Color shown, one Undo step a stroke, until the tab is left.
- **Read-only code dock open:** toggled by the layout file button in Settings; sits beside the canvas with a resize handle (`ui/shared/panes.tsx`, width remembered in `SETTING_KEYS.codeDockWidth`). Shows the open layer's `[[layer]]` entry cut from the rendered TOML file and updates live when switching layers or editing keys; boards without document tools fall back to Rynk notation row by row with a note. Copy writes to the system clipboard and never touches the key clipboard or layout.
- **A combo open in Focus Mode:** the keys are found by their place or by what they do on the layer shown (`combo-matching`, `useComboFocus.setMatching`, `comboWithMatching` in `src/model/combos.ts`); switching carries the keys over and leaves out any that cannot be placed (a key that does nothing, an action on no key or on several), with a toast; the action and the layers stay (`ComboMatching.click.test.tsx`). A combo that matches actions lists its trigger actions (`combo-triggers`, `ui/keymap/ComboTriggers.tsx`): "Add a key…" opens the key picker, and the action picked, which need not sit on any key, becomes a trigger (`toggleComboAction`, `useComboFocus.toggleAction`); a trigger is taken out again from its row; a link opens the Timings tab of Properties at the combo timeout (`ComboTriggers.click.test.tsx`). Combos have no section of their own: they are made and edited here, listed in the side panel. On a phone the side panel is a drawer, which picking a layer or Create combo closes. Under the layers, **+ Add layer** adds an empty one after the last, shows it and asks for its name (`AddLayer.tsx`, the `add_layer` operation); it is off, saying why, when every slot is in use (`add-layer.click.test.tsx`).
- **Why is this key lit?** (in the Lights panel one line, "Showing: …", naming what covers the key) For the key the editor shows, on the layer shown: its status lights (Remove: those rules go), built-in status lights, its light on the layer (Remove: `clear_scene_cells` on that key; status lights stay), the built-in light, the effect and the background ("Turn off for all keys", as their own switches do). Built-in ones have no action. Nothing asks first; the message says "{source} removed from this key {where}". A key nothing lights says so.
- **What the keyboard lacks, the key picker leaves out:** no Lighting tab and no lighting keys without lighting, no Bluetooth output keys without Bluetooth, no combo toggle without combos, no Macros or Tap patterns tab without them; a lighting key on a board without lighting opens on Keys (`ActionEditor.tabs.test.tsx`).

## Actions and messages

- Key menu (right-click, long press): the key's address and what it does, with a light tab open its colour (boards that store lights), Copy, Paste (on this board or across mapped boards such as Glove80 ↔ Go60, keeping shape and mapping thumbs, or refused whole), with a light tab open, Paste style (boards that store lights: only the copied keys' lights, each key's scene cell or none, never what the keys do; `paste_key_style`; disabled until keys are copied, when they come from an unmapped board, or when they were copied without lights), "Show details…", "Same as layer below" (disabled: "It already is"), "Clear key" (disabled: "It does nothing already").
- Layer and combo row menus (`src/ui/sidepanel/SidePanel.tsx`, `ComboList.tsx`) also offer "Show details…", opening the same Friendly, RMK and JSON window for the layer or combo (`src/workbench/row-reports.ts`, `row-reports-file.ts`).
- The details windows (key, layer, combo, behavior; `DetailsDialog.tsx`, laid out as GLIDE's): a header (for a key its picture, its place and "Key LH C5R3"; for a row its name) with the Friendly, RMK and JSON switch; one reading area of a fixed height; "Show Markdown" / "Show formatted" (Friendly only) shows the text Copy gives; Close; Copy reads "Copied" for a moment and toasts what was copied. Escape or a click outside closes. Copy never touches the key clipboard.
- A move that ends without moving anything is a toast: "Nothing moved: the move was cancelled", "Nothing moved: the layer changed", "Nothing moved: the key was dropped where it was"; a swap or copy is a toast naming both keys. The pill keeps only what is under way, and a refused paste until the next copy or paste (`key-moves.click.test.tsx`).
- Every key write passes Guard; a stop or a question comes from Guard with its label ([STYLE-GUIDE.md](../../STYLE-GUIDE.md)).

## What adapts

Board geometry and labels come from the board's profile (`src/model/boards/`); the Lights switch ([lights.md](lights.md)) and, under it, the key menu's colour from the lighting capabilities (`lighting.scenes`, `lighting.compiled`); On Double Tap from `keys.doubleTap`; Other Behaviors from the Behavior Library's kinds.

## Tests

`src/ui/keymap/KeymapCenter.click.test.tsx`, `KeyAppearance.click.test.tsx`, `KeySummary.click.test.tsx`, `src/ui/print/print-layer.click.test.tsx`, `key-editor-follows.click.test.tsx`, `paste-keys.click.test.tsx`, `clipboard.click.test.tsx`, `KeyDetails.click.test.tsx`, `CodeDock.test.tsx`, `CodeDock.click.test.tsx`, `KeyEditor.test.tsx`, `KeyHoverCard.test.tsx`, `src/ui/lighting/LightsStatusTab.click.test.tsx`, `WhyLit.click.test.tsx`, `src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/lighting/canvas-lights.click.test.tsx`, `ComboLayers.click.test.tsx`, `ComboMatching.click.test.tsx`, `ComboTriggers.click.test.tsx`, `useKeySelection.test.ts`; `src/ui/clipboard/ClipboardBar.click.test.tsx`; `src/ui/every-screen.test.tsx`, `src/ui/details/RowDetails.test.tsx`, `RowDetails.click.test.tsx`.
