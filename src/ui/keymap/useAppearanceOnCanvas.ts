// Appearance's part of the keymap's canvas (ui/shared/canvas/part.ts, ADR 0094): the
// colors, picture and label given to a key, unless Hidden is on, and Paint,
// which gives a key the brush's colors on the layer shown.

import { decorationAt } from "../../model/decorations";
import type { KeyView } from "../../model/keyboard";
import type { CanvasPart } from "../shared/canvas/part";
import { useWorkbench } from "../shared/state";
import { useAppearance } from "./appearanceStore";

export function useAppearanceOnCanvas() {
  const { bundle, state, io } = useWorkbench();
  const { hidden, painting, brush } = useAppearance();
  const layer = state.view.uiLayer;
  const offsetOf = (key: KeyView) => key.row * bundle.caps.num_cols + key.col;
  return {
    decoration: (key) => (hidden ? undefined : decorationAt(state.notes.decorations, layer, offsetOf(key))),
    presses: { brush: painting ? (key) => void io.decorate(layer, [offsetOf(key)], brush) : null },
  } satisfies CanvasPart;
}
