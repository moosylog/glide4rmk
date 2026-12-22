# Keymap

## Purpose

The main screen: the keyboard drawn as it is, one layer at a time, where a key is chosen, moved, copied and edited. Nothing here writes to the keyboard itself; every change goes through `io` and the mode decides when it is sent (ADR 0008, 0010).

## Diagram

```
+------------------------------------------------------------------------------+
| TOP BAR  name [props]  Open  Save▾  … Undo Redo   [chip: Draft · 3 changes]  |
+----------------+-------------------------------------------------------------+
| SIDE PANEL     |  Layer heading                        [ pill / clip bar ]   |
| Layers|Combos  |     +-----------------+     +-----------------+             |
| Behavior       |     |  left half      |     |  right half     |  hover card |
| Library >      |     +-----------------+     +-----------------+             |
|                +-------------------------------------------------------------+
|                | KEY EDITOR  key + slots | Pick Key | Switch Layer |          |
|                |  On Tap / On Hold / …   | Other Behaviors | Appearance       |
+----------------+-------------------------------------------------------------+
```

With Settings → Key editor on Side, the editor is a column beside the keyboard.

## Parts

| Part | Files |
|---|---|
| Keyboard, layer heading, drag-to-move, key menu, hover card | `src/ui/keymap/KeymapCenter.tsx`, `src/ui/KeyboardCanvas.tsx`, `src/ui/canvas/`, `src/ui/keymap/KeyHoverCard.tsx` |
| Pill over the canvas (a move under way, a paste refused; on a touch screen the how-to hint, in a row of its own so it covers no key) | `src/ui/keymap/CanvasPill.tsx`, `canvasHint.ts` |
| Keys \| Lights (ADR 0099): under Lights the board shows what the keyboard shows with the layer picked in the list: effects, key lights, try-out and status lights, brightness, "Lights off". Above it, "With your changes \| On the keyboard now" while they differ, "Show as if:" (the locks always, battery, USB and Bluetooth where a light asks about them), and at most one line, "Only a picture" while one is pressed | `src/ui/lighting/LitCanvas.tsx`, `useBoardLights.ts`, `LightsBar.tsx`, `src/workbench/lights-shown.ts`, `src/model/lighting/preview-conditions.ts`, `led-positions.ts` |
| Clipboard bar (what is copied, Copy and Paste, the keys a paste would overwrite outlined) | `src/ui/clipboard/ClipboardBar.tsx`, `clip-bar` |
| Selecting keys (click, ⌘/Ctrl, Shift, mouse and touch drag), arrow keys | `src/ui/keymap/useKeySelection.ts`, `useArrowKeys.ts`, `src/model/key-selection.ts` |
| Key editor: the key, its behavior line, slots; tabs Pick Key, Switch Layer, Other Behaviors, Appearance (a key's colour, label and picture, kept in the layout file: ADR 0094, 0095, `KeyAppearance.tsx`) | `src/ui/keymap/EditorPanel.tsx`, `KeyEditor.tsx`, `KeyBehavior.tsx`, `editorTabs.ts`, `PickKey.tsx`, `SwitchLayer.tsx`, `OtherBehaviors.tsx`, `KeyAppearance.tsx`, `src/ui/keyface/pictures.ts`, `src/model/decorations.ts`, `src/model/key-address.ts`, `src/model/layer-kinds.ts`, `src/model/action-catalog.ts` |
| Lights panel, under the board while it is on Lights (ADR 0099): the key editor's shape, Lights and brightness at the left. All: the effect, its colours and speed. Status: the clicked key's status light, ready-made setups and the status lights set. Advanced: the second effect, effect settings, RGB Studio, Try out, each layer's lights (copy, clear, limits), built-in lights, background. A pick is stored at once; what a dragged slider shows plays on the board before it is let go. Key: a few colours and "…" for any other, Steady/Blink/Breathe and speed, Off, No colour, Paint, Select, and one line on why the key looks so | `src/ui/lighting/BoardEditor.tsx`, `LightsEditor.tsx`, `LightsAllTab.tsx`, `LightsKeyTab.tsx`, `LightsStatusTab.tsx`, `LightsAdvancedTab.tsx`, `Slider.tsx`, `src/ui/properties/EffectParts.tsx`, `useLightsBoard.ts`, `src/ui/keymap/PaintTools.tsx` |
| Why is this key lit? (the Lights panel's Key tab, one line with its action) | `src/ui/keymap/WhyLit.tsx`, `src/model/lighting/compositor.ts` (`keySources`), `src/ui/lighting/useLightActions.ts` |
| Key, layer and combo details windows (Friendly, RMK, JSON) | `src/ui/keymap/KeyDetails.tsx`, `src/ui/details/DetailsDialog.tsx`, `src/ui/details/RowDetails.tsx`, `key-details`, `layer-details`, `combo-details` |
| Read-only code dock beside the canvas (open layer's TOML entry, or Rynk notation on boards without layout files; Copy and resizable pane) | `src/ui/keymap/CodeDock.tsx`, `src/ui/keymap/codeDockStore.ts`, `src/workbench/key-report-file.ts`, `src/config/toml-fragment.ts` |
| Touchpads on the canvas and their window ([touchpads.md](touchpads.md)) | `src/ui/pointing/` |
| Pick Key → Mouse → Speed while held. Searching for touchpad, trackpad or trackball speed finds the same three MouseAccel keys. Keycaps show ¼×, ½× and 2×. | `src/ui/keymap/pickKey.ts`, `src/ui/labels.ts` |
| Combo focus (a combo edited on the board) | `src/ui/keymap/ComboFocusCanvas.tsx`, `ComboEditor.tsx`, `combo-focus` |

## Narrow screens

- Below the `lg` width the editor (keys, lights or a combo) goes under the board and the page scrolls (`src/ui/Workbench.tsx`), so it never covers the board or squeezes the selected key's heading away. The canvas then has a set height (`KeymapCenter.tsx`, `ComboFocusCanvas.tsx`): the drawing needs one.
- The Focus Mode bar of a combo takes its own row of the canvas (`topTakesRoom`, `src/ui/canvas/BoardWell.tsx`), so it covers no key.
- The top bar (`src/ui/TopBar.tsx`) wraps onto a second row from the `sm` width up when it does not fit, so no button is cut off; on a phone (`usePhone`) it keeps Undo and Save beside the connection chip, and one ⋮ menu holds the rest: Redo, the screens, "What do you want to do?", Check, Flows, Layout properties, Settings, Close, Open and the ways to save (`PhoneTools.tsx`). Where the editor is under the board and the window is at least 700 px tall, the board stays put while the page scrolls. The wordmark's text shows from 1680 px and the word "Check" from 1280 px, their icons always. The active layer is marked in the layer list only; the battery is in the connection chip's menu.

## States

- **By keyboard:** the board is one Tab stop and the arrows move between keys (ADR 0107).
- **One key selected:** the editor shows it. **Several selected:** the editor edits the last; only a light's choice reaches all.
- **A move under way:** the pill says so (a key picked up with Space: what Space and Escape do next); changing the layer cancels it.
- **Something on the clipboard:** the bar takes the hint's place.
- **Lights:** the Keys view shows none and sets none (ADR 0102): the board's Lights switch is the way.
- **A layer on paper or as a picture:** Save's menu, "This layer": Print… (the browser's print dialog, a PDF too) and Save as a picture (PNG); the sheet is the layer's name over the canvas drawn as the screen draws it, in a light theme (ADR 0096; `src/ui/print/`, `src/ui/keyface/keyLook.ts`).
- **A key with an appearance:** its colour is the cap (a light's colour over it still wins), its label is the legend, its picture the face when it is one of GLIDE's (ADR 0095; the Key appearance tab searches them); none of it is sent to the keyboard (`KeyAppearance.click.test.tsx`).
- **Read-only code dock open:** toggled by the layout file button in Settings; sits beside the canvas with a resize handle (`ui/panes.tsx`, width remembered in `SETTING_KEYS.codeDockWidth`). Shows the open layer's `[[layer]]` entry cut from the rendered TOML file and updates live when switching layers or editing keys; boards without document tools fall back to Rynk notation row by row with a note. Copy writes to the system clipboard and never touches the key clipboard or layout.
- **A combo open in Focus Mode:** the keys are found by their place or by what they do on the layer shown (`combo-matching`, `useComboFocus.setMatching`, `comboWithMatching` in `src/model/combos.ts`); switching carries the keys over and leaves out any that cannot be placed (a key that does nothing, an action on no key or on several), with a toast; the action and the layers stay (`ComboMatching.click.test.tsx`). A combo that matches actions lists its trigger actions (`combo-triggers`, `ui/keymap/ComboTriggers.tsx`): "Add a key…" opens the key picker, and the action picked, which need not sit on any key, becomes a trigger (`toggleComboAction`, `useComboFocus.toggleAction`); a trigger is taken out again from its row; a link opens Layout properties' Options tab at the combo timeout (`ComboTriggers.click.test.tsx`). Combos have no section of their own: they are made and edited here, listed in the side panel. On a phone the side panel is a drawer, which picking a layer or Create combo closes. Under the layers, **+ Add layer** adds an empty one after the last, shows it and asks for its name (`AddLayer.tsx`, the `add_layer` operation); it is off, saying why, when every slot is in use (`add-layer.click.test.tsx`).
- **Try-out limit:** the keyboard holds only so many try-out lights (64 on the Glove80 and Go60). The panel counts them; a key past the limit gets none, and a message says so.
- **Why is this key lit?** (in the Lights panel one line, "Showing: …", naming what covers the key) For the key the editor shows, on the layer shown: its status lights (Remove: those rules go), built-in status lights, its try-out light (Clear), its light on the layer (Remove: `clear_scene_cells` on that key; status lights stay), the built-in light, the effect and the background ("Turn off for all keys", as their own switches do). Built-in ones have no action. Nothing asks first; the message says "{source} removed from this key {where}". A key nothing lights says so.
- **What the keyboard lacks, the key picker leaves out:** no Lighting tab and no lighting keys without lighting, no Bluetooth output keys without Bluetooth, no combo toggle without combos, no Macros or Tap patterns tab without them; a lighting key on a board without lighting opens on Keys (`ActionEditor.tabs.test.tsx`).

## Actions and messages

- Key menu (right-click, long press): the key's address and what it does, under Lights its colour (boards that store lights), Copy, Paste (on this board or across mapped boards such as Glove80 ↔ Go60, keeping shape and mapping thumbs, or refused whole), under Lights, Paste style (boards that store lights: only the copied keys' lights, each key's scene cell or none, never what the keys do; `paste_key_style`; disabled until keys are copied, when they come from an unmapped board, or when they were copied without lights), "Show details…", "Same as layer below" (disabled: "It already is"), "Clear key" (disabled: "It does nothing already").
- Layer and combo row menus (`src/ui/sidepanel/SidePanel.tsx`, `ComboList.tsx`) also offer "Show details…", opening the same Friendly, RMK and JSON window for the layer or combo (`src/workbench/row-reports.ts`, `row-reports-file.ts`).
- A move that ends without moving anything is a toast: "Nothing moved: the move was cancelled", "Nothing moved: the layer changed", "Nothing moved: the key was dropped where it was"; a swap or copy is a toast naming both keys. The pill keeps only what is under way, and a refused paste until the next copy or paste (`key-moves.click.test.tsx`).
- Every key write passes Guard; a stop or a question comes from Guard with its label ([STYLE-GUIDE.md](../../STYLE-GUIDE.md)).

## What adapts

Board geometry and labels come from the board's profile (`src/model/boards/`); the Lights switch ([lights.md](lights.md)) and, under it, the key menu's colour from the lighting capabilities (`lighting.scenes`, `lighting.compiled`); On Double Tap from `keys.doubleTap`; Other Behaviors from the Behavior Library's kinds.

## Tests

`src/ui/keymap/KeymapCenter.click.test.tsx`, `KeyAppearance.click.test.tsx`, `src/ui/print/print-layer.click.test.tsx`, `key-editor-follows.click.test.tsx`, `paste-keys.click.test.tsx`, `clipboard.click.test.tsx`, `KeyDetails.click.test.tsx`, `CodeDock.test.tsx`, `CodeDock.click.test.tsx`, `KeyEditor.test.tsx`, `KeyHoverCard.test.tsx`, `src/ui/lighting/LightsStatusTab.click.test.tsx`, `WhyLit.click.test.tsx`, `src/ui/lighting/LightsEditor.click.test.tsx`, `ComboLayers.click.test.tsx`, `ComboMatching.click.test.tsx`, `ComboTriggers.click.test.tsx`, `useKeySelection.test.ts`; `src/ui/clipboard/ClipboardBar.click.test.tsx`; `src/ui/every-screen.test.tsx`, `src/ui/details/RowDetails.test.tsx`, `RowDetails.click.test.tsx`.
