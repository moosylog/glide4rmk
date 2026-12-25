# Touchpads

## Purpose

A keyboard's pointing devices (the Go60's touchpads today) set up as GLIDE's touchpad window does it, for someone who does not know what a divisor is: what each does by default and on a layer of its own. It shows before it tells, and the mouse is the picture for every device (ADR 0114). Nothing here writes to the keyboard itself: each change goes to the draft (or in Live to the keyboard after a pause) through `io.setPointing`, judged by Guard, and Undo takes it back. There is no Cancel or Apply.

## Diagram

```
canvas                        window
  .-------------.             +--------------------------------------------------------------+
 /  [mode icon]  \            | [mouse] Left touchpad                                      × |
|    Pointer      |  click →  +-------------+------------------------------------------------+
|    [mouse]      |           | Every layer | [Pointer|Scroll|Precise|Arrows|Drag|Hold-drag|Keys]
 \                /            | + For one…   | [moving mouse] → [screen]      ↺ Reset    (i)  |
  '-------------'             |        (i)  | (Arrows, Keys: keycaps around a mouse, on/off) |
                              |             | SPEED (i) ——o———      | CLICK OR TAP           |
                              |             | > Exact numbers       | [big mouse] [by name]  |
                              |             | REVERSE [←→] [↑↓]     |                    (i) |
                              +-------------+------------------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| The pad on the canvas: a round keycap with its mode's icon and word, the mouse with the button a tap ends up as (or arrow keys), its name and summary as its tooltip and accessible name; with a light tab open it is faint, says "no lights" and does nothing (`src/ui/lighting/LitCanvas.tsx`); drawn only with the `pointing` capability and a place from the board's profile | `src/ui/pointing/usePadsOnCanvas.tsx`, `src/ui/shared/canvas/devices.tsx`, `PadLegend.tsx`, `ModeIcon.tsx`, `src/model/boards/go60.ts` |
| The window (a modal that holds the focus; Escape closes a key picker first), its title and the states without settings | `src/ui/pointing/TouchpadWindow.tsx`, `useDialogFocus.ts`, `touchpadWindow.ts` |
| The rail: the default ("Every layer", or "Other layers"), each layer of its own with its mode's icon and remove, "+ For one layer…", what a layer is on an (i); on a phone it scrolls with the settings | `src/ui/pointing/LayerRail.tsx` |
| The mode choice (icon tiles with the pads' words), the chosen mode's moving picture with one short line beside it (the pad's words, "For fine aiming" for Precise; steps for Drag and Hold-drag), Reset, what is not shown | `src/ui/pointing/ModeEditor.tsx`, `PadDemo.tsx`, `Info.tsx`, `src/ui/shared/canvas/ModeIcon.tsx` |
| Speed (seven steps, exact numbers on request, the speed keys on an (i)); direction as one picture tile per axis, its full sentence as its name; the directions that press keys, ticked when on | `src/ui/pointing/SpeedField.tsx`, `ModeFields.tsx`, `CheckMark.tsx`, `padWords.ts` |
| Swap with the other touchpad (a keyboard with two): both pads' defaults and layers swapped, one Undo step | `src/ui/pointing/TouchpadWindow.tsx`, `swapPointingDevices` in `src/model/pointing.ts` |
| The keys, as keycaps around a mouse, shown first for Arrows and Keys, dimmed where the direction is off; each opens the key picker, brought into view | `src/ui/pointing/KeyPad.tsx`, `intoView.ts` |
| Click or tap, for every mode: Cursor's button (another than left is stored as CursorRemap); Scroll's and Sniper's the pad's own left click, shown alone, locked, why on an (i); Keypad's key; Drag's and Press's held button; Caret's nothing | `src/ui/pointing/TapField.tsx`, `ButtonPicker.tsx`, `pointingTap` in `src/model/pointing-settings.ts` |
| The button, as GLIDE's click choice: a mouse whose parts are clicked, and left, right, middle, back and forward by name | `src/ui/pointing/ButtonPicker.tsx`, `src/ui/shared/canvas/MouseDrawing.tsx`, `.mouse-*` in `src/index.css` |
| A fitted touchpad module: drawn and clickable only where the firmware drives it, as that pointing device (ADR 0081, 0083); else kept in the layout and not shown | `src/ui/pointing/usePadsOnCanvas.tsx`, `src/model/boards/add-ons.ts` |
| A board's devices without a place on the drawing, beside an encoder: Configure, remove, add by number | `src/ui/pointing/DeviceList.tsx` |
| The rules behind all of it | `src/model/pointing.ts` (rail, modes offered), `src/model/pointing-speed.ts`, `src/model/pointing-settings.ts` |

## States

- **Default row chosen:** what the pad does on every layer without one of its own. The window opens on the open layer's own row when it has one.
- **A layer's row chosen:** that layer's setting; removing it makes the layer use the default again.
- **Every override in use** (16 for all pads): no "+ For one layer…"; a line says why.
- **A mode the firmware lacks:** Keypad is in the row only where the firmware has it, and Cursor's tap button can be chosen only where it has CursorRemap; either is offered anyway where the file already uses it, so nothing in a file is lost. CursorRemap is shown as Cursor with its tap's button.
- **Speed between steps or uneven axes:** the step nearest is named "About …" and the exact numbers open by themselves.
- **Held speed keys** apply to pointer movement on firmware built with `follow_mouse_accel`. The speed field explains the three factors only when the pad moves the pointer. Scrolling and keys keep their configured rates. The firmware setting has no Rynk field.
- **A button the window cannot name** (several, or beyond Back and Forward): none is selected and a line says it is kept as it is.
- **Settings it does not show** (Drag's gesture button, an unnamed button): "1 advanced setting is kept as it is. Nothing to do."
- **Settings not read:** "check the connection, then read again" with the read's error, and "Read again"; **firmware without pointing settings:** says so. **A pad not in the configuration:** offers to set it up.

## What GLIDE has that RMK has not

GLIDE's temporary layer while the pad is used, its click mapper (tap = a chosen click or action) and Turn 90° are ZMK input processors; RMK's pointing configuration has none of them, so the window does not show them. RMK passes the pad's own click through as a left click in Cursor, Sniper, Scroll and Drag, and remaps it only with the pointer moving (CursorRemap: GLIDE's five buttons, or Nothing), so Scroll's and Sniper's tap is shown but cannot be changed; that needs a firmware change (a remap for every mode). GLIDE's "Action" on a tap has no RMK equivalent beyond Keypad's key. GLIDE's "Turn off movement" is not ported.

## Messages

Every label and picture name is a term (`src/ui/shared/terms-pointing.ts`). The RMK voice differs in the mode words (on the canvas and the choice), the exact numbers' labels and the read errors; summaries end as GLIDE's ("tap = right click"); the speed names are GLIDE's ("Very slow" … "Very fast"). A refusal other than Guard's (a Send running) is shown at the window's foot; Guard speaks with its label.

## Tests

`src/ui/pointing/touchpads.click.test.tsx` (canvas to window, each mode, a layer added and removed, Undo, what reached the keyboard in Live, which boards draw pads), `src/ui/keymap/touchpads.click.test.tsx` and `touchpads-driven.click.test.tsx` (modules), `touchpad-file.click.test.tsx` (a Go60 file with every mode opens, is edited and saves the same), `TouchpadWindow.test.tsx` (states without settings, both voices), `src/model/pointing-settings.test.ts`, `src/ui/shared/KeyboardCanvas.test.tsx`.
