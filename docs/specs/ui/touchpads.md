# Touchpads

## Purpose

A keyboard's touchpads set up as GLIDE's touchpad window does it, for someone who does not know what a divisor is: what each pad does by default and on a layer of its own. Nothing here writes to the keyboard itself: each change goes to the draft (or in Live to the keyboard after a pause) through `io.setPointing`, judged by Guard, and Undo takes it back. There is no Cancel or Apply.

## Diagram

```
canvas                        window
  .-------------.             +--------------------------------------------------------------+
 /  [pad icon]   \            | [icon] Left touchpad                                       × |
|  Left touchpad  |           |        Scrolls · slow                                         |
|  Scrolls · slow |  click →  +----------------------+---------------------------------------+
|click to configure|          | Default — all other  | WHAT THE PAD DOES                     |
 \               /            |   layers             | [Cursor|Scroll|Sniper|Caret|Drag|…]   |
  '-------------'             | Symbol Nav   Caret 🗑 | > More  (CursorRemap)                 |
                              | + Add a layer…       | Scroll: moving your finger scrolls…   |
                              |                      | SPEED  ——o—————  Slow   Exact numbers… |
                              |                      | DIRECTION [Flip horizontal][Flip vert.]|
                              +----------------------+---------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| The pad on the canvas: its name, what it does on the open layer, "click to configure"; drawn only with the `pointing` capability and a place from the board's profile | `src/ui/pointing/usePadsOnCanvas.ts`, `src/ui/canvas/devices.tsx`, `src/model/boards/go60.ts` |
| The window, its title and the states without settings | `src/ui/pointing/TouchpadWindow.tsx`, `touchpadWindow.ts`, `PadIcon.tsx` |
| The rail: the default, each layer of its own with remove, "+ Add a layer…" | `src/ui/pointing/LayerRail.tsx` |
| The mode choice, its one-line explanation, what is not shown | `src/ui/pointing/ModeEditor.tsx` |
| Speed (seven steps, exact numbers on request), flips, directions, keys, buttons by name | `src/ui/pointing/SpeedField.tsx`, `ModeFields.tsx`, `padWords.ts` |
| A board's devices without a place on the drawing, beside an encoder: Configure, remove, add by number | `src/ui/pointing/DeviceList.tsx` |
| The rules behind all of it | `src/model/pointing.ts` (rail, modes offered), `src/model/pointing-speed.ts`, `src/model/pointing-settings.ts` |

## States

- **Default row chosen:** what the pad does on every layer without one of its own. The window opens on the open layer's own row when it has one.
- **A layer's row chosen:** that layer's setting; removing it makes the layer use the default again.
- **Every override in use** (16 for all pads): no "+ Add a layer…"; a line says why.
- **A mode the firmware lacks:** Keypad is in the row only where the firmware has it, CursorRemap under "More" only where it has it; either is offered anyway where the file already uses it, so nothing in a file is lost. "More" opens by itself when CursorRemap is chosen.
- **Speed between steps or uneven axes:** the step nearest is named "About …" and the exact numbers open by themselves.
- **A button the window cannot name** (several, or not left, right or middle): none is selected and a line says it is kept as it is.
- **Settings it does not show** (Drag's gesture button, an unnamed button): "This setup also has 1 advanced setting not shown here; it is kept exactly as it is."
- **Settings not read:** the read's error and "Retry read"; **firmware without pointing settings:** says so. **A pad not in the configuration:** offers to set it up.

## What GLIDE has that RMK has not

GLIDE's temporary layer while the pad is used, its click mapper (tap = a chosen click or action) and Turn 90° are ZMK input processors; RMK's pointing configuration has none of them, so the window does not show them. A tap's button is CursorRemap's (under "More") and Keypad's tap key. Swapping the two pads is not ported.

## Messages

Mode lines and every label are terms (`src/ui/terms-pointing.ts`, both voices); the speed names are GLIDE's ("Very slow" … "Very fast"). A refusal other than Guard's (a Send running) is shown at the window's foot; Guard speaks with its label.

## Tests

`src/ui/pointing/touchpads.click.test.tsx` (canvas to window, each mode, a layer added and removed, Undo, what reached the keyboard in Live, which boards draw pads), `touchpad-file.click.test.tsx` (a Go60 file with every mode opens, is edited and saves the same), `TouchpadWindow.test.tsx` (states without settings, both voices), `src/model/pointing-settings.test.ts`, `src/ui/KeyboardCanvas.test.tsx`.
