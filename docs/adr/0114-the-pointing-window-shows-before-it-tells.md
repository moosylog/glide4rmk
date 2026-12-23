# 0114. The pointing window shows before it tells

**Status:** Accepted

## Context

The window (touchpads today, any pointing device in principle) was complete but needed reading: a sentence per mode, two long notes, a finger-and-arrow legend, five greyed choices where a tap cannot be changed. On a phone its key picker pushed it sideways.

## Decision

- The mouse is the picture for every device, since each is a mouse to the computer. No picture assumes a finger or a round pad.
- Each mode has a moving picture (`PadDemo.tsx`): a mouse and what happens on screen. Its resting frame tells the same, so "reduce motion" loses nothing. Its sentence is the picture's name and an (i). Beside it, one short line, or the steps for Drag and Hold-drag.
- A longer explanation sits behind an (i) that a tap and the keyboard reach (`Info.tsx`), never only a tooltip. Errors, warnings and why something cannot be changed stay on screen.
- The modes are icon tiles with the words the pads on the keyboard use, so the friendly voice says Pointer, Precise, Arrows, Hold-drag and Keys in both places. This ends "RMK's names in both voices" for the choice.
- Where the tap's button cannot be chosen only that button shows, locked. The others were not settings.
- The window is a modal that holds the focus and keeps its height.

## Alternatives

- The mouse swapped for small tiles, or for a finger on a round pad: only fits a touchpad.
- The layer list tucked under "advanced": hides that some layers differ.
- A Done button or a "saved" mark: a new feature.

## Consequences

Fewer words on screen; a new mode needs a picture. Arrows and Keys still scroll a little on a desktop. The pictures are not checked against a real device.

## Kept true by

`src/ui/pointing/touchpads.click.test.tsx`, `src/ui/pointing/touchpad-file.click.test.tsx`, `src/ui/pointing/TouchpadWindow.test.tsx`
