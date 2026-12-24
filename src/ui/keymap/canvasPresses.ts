// Who takes a press on the keymap's canvas, first to last. This is the one
// place that order is written (ADR 0125); a feature only says what it does with
// a press that reaches it (ui/canvas/part.ts).
//
//   1. a board that is only for show: nothing more happens
//   2. a feature waiting for a key (never a secondary click); such a press picks no key up
//   3. selecting: Select on, Ctrl or ⌘, Shift; a secondary click ends here, for the key menu
//   4. the brush, for the key and those the press is dragged over
//   5. a plain press: the key alone is selected, and a drag picks it up
//
// Enter and Space go the same way without the brush: Enter selects, Space
// moves (not on a board only for show). Escape is only for the move, whatever
// the board. On the empty board: a feature, then the brush's stroke, then the
// selection is cleared.

import type { KeyView } from "../../model/keyboard";
import type { PartPresses } from "../canvas/part";
import { beginStroke } from "../draft/useHistory";
import type { KeyboardCanvasProps } from "../KeyboardCanvas";
import type { WorkbenchContextValue } from "../state";
import type { useKeyMoves } from "./useKeyMoves";
import type { useKeySelection } from "./useKeySelection";

type Presses = Pick<KeyboardCanvasProps, "onKeyPointerDown" | "onKeyPointerEnter" | "onKeyKeyboardActivate" | "keyDraggable" | "onBackgroundPointerDown">;

export function canvasPresses({
  part,
  brush: inHand,
  chosen,
  moves,
  dispatch,
  io,
}: Pick<WorkbenchContextValue, "dispatch" | "io"> & {
  part: PartPresses;
  /** The brush in hand, whoever's it is. */
  brush: PartPresses["brush"];
  chosen: ReturnType<typeof useKeySelection>;
  moves: ReturnType<typeof useKeyMoves>;
}): Presses {
  const select = (key: KeyView) => dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });
  // On a board only for show the brush rests, for a drag over its keys too.
  const brush = part.inert ? null : inHand;
  // Whether a feature took the press under way. The canvas asks keyDraggable just
  // after the press, when what the feature waited for is already over.
  let taken = false;
  return {
    onKeyPointerDown(key, event) {
      taken = false;
      if (part.inert) return;
      moves.cancelKeyboardMove();
      const secondary = chosen.secondary(event);
      taken = !secondary && part.take(key);
      if (taken) return;
      if (chosen.press(key, event) || secondary) return;
      if (!brush) return select(key);
      // A stroke is one Undo step.
      beginStroke(io);
      chosen.paint(key, event);
      brush(key);
    },
    onKeyPointerEnter(key, event) {
      // A finger enters only the key it lands on, just before the press that paints it.
      if (event.pointerType === "touch" || !(event.buttons & 1) || chosen.cross(key)) return;
      brush?.(key);
    },
    onKeyKeyboardActivate(key, event) {
      if (event.key === "Escape") return moves.keyboardStep(key, event);
      if (part.inert && event.key === "Enter") return;
      if (part.take(key)) return;
      if (chosen.activate(key, event)) return moves.cancelKeyboardMove();
      if (event.key === "Enter") select(key);
      else if (!part.inert) moves.keyboardStep(key, event);
    },
    keyDraggable: () => !taken && !part.inert && !brush && !chosen.dragSelects() && !part.waiting(),
    onBackgroundPointerDown() {
      moves.cancelKeyboardMove();
      if (part.takeEmpty()) return;
      // A drag with the brush can start off the keys too: it is still one stroke.
      if (brush) beginStroke(io);
      dispatch({ type: "select", selection: null });
    },
  };
}
