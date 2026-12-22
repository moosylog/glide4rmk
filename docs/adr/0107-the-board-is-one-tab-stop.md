# 0107. The board is one Tab stop

**Status:** Accepted

## Context

Every key was its own Tab stop: 80 presses to get past a Glove80. A screen reader heard matrix numbers ("row 0, column 1") that match nothing on screen.

## Decision

- One key takes Tab: the selected one, else the one focus was on last, else the first. The arrows move focus to the key that way (`ui/KeyboardCanvas.tsx`); with a key selected, the selection walks with them as before.
- A key is read out by the place the editor shows ("Left hand · row 3, column 2").

## Kept true by

`src/ui/board-tab-stop.click.test.tsx`
