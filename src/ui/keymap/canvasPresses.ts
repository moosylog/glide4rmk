// Who takes a press on the keymap's canvas, first to last. This is the one
// place that order is written (ADR 0125); a feature only says what it does with
// a press that reaches it (ui/shared/canvas/part.ts).
//
//   1. a board that is only for show: nothing more happens, and no brush works
//   2. a feature waiting for a key (never a secondary click); such a press picks no key up
//   3. selecting: Select on, Ctrl or ⌘, Shift; a secondary click ends here, for the key menu
//   4. the brush, for the key and those the press is dragged over: lighting's, else Appearance's
//   5. a plain press: the key alone is selected, and a drag picks it up
//
// Enter and Space go the same way without the brush: Enter selects, Space
// moves. Escape cancels a move wherever the focus is (useKeyMoves.ts). On the
// empty board: a feature, then the selection is cleared; a drag from there moves
// the board (shared/canvas/BoardWell.tsx). Only a press on a key starts painting or
// selecting: a drag that began anywhere else does nothing to the keys it crosses.

import type { KeyView } from "../../model/keyboard";
import type { PartPresses } from "../shared/canvas/part";
import { beginStroke } from "../draft/useHistory";
import type { KeyboardCanvasProps } from "../shared/KeyboardCanvas";
import type { WorkbenchContextValue } from "../shared/state";
import type { useKeyMoves } from "./useKeyMoves";
import type { useKeySelection } from "./useKeySelection";

type Presses = Pick<KeyboardCanvasProps, "onKeyPointerDown" | "onKeyPointerEnter" | "onKeyKeyboardActivate" | "keyDraggable" | "onBackgroundPointerDown">;

/** What the features do with a press as one, asked in the order written here. */
export function pressesInOrder({ lighting, appearance }: { lighting: PartPresses; appearance: PartPresses }): Required<PartPresses> {
  const order = [lighting, appearance];
  const inert = order.some((part) => part.inert);
  return {
    inert,
    take: (key) => order.some((part) => part.take?.(key)),
    takeEmpty: () => order.some((part) => part.takeEmpty?.()),
    waiting: () => order.some((part) => part.waiting?.()),
    choosing: order.map((part) => part.choosing).find(Boolean) ?? null,
    brush: inert ? null : (order.map((part) => part.brush).find(Boolean) ?? null),
  };
}

export function canvasPresses({
  part,
  chosen,
  moves,
  dispatch,
  io,
}: Pick<WorkbenchContextValue, "dispatch" | "io"> & {
  part: Required<PartPresses>;
  chosen: ReturnType<typeof useKeySelection>;
  moves: ReturnType<typeof useKeyMoves>;
}): Presses {
  const select = (key: KeyView) => dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });
  const { brush } = part;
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
      if (event.pointerType !== "touch" && event.buttons & 1) chosen.cross(key);
    },
    onKeyKeyboardActivate(key, event) {
      if (part.inert) return;
      if (part.take(key)) return;
      if (chosen.activate(key, event)) return moves.cancelKeyboardMove();
      if (event.key === "Enter") select(key);
      else moves.keyboardStep(key);
    },
    keyDraggable: () => !taken && !part.inert && !brush && !chosen.dragSelects() && !part.waiting(),
    onBackgroundPointerDown() {
      moves.cancelKeyboardMove();
      if (!part.takeEmpty()) dispatch({ type: "select", selection: null });
    },
  };
}
