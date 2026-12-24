// One layer as a sheet: its name over the keyboard, every key drawn as on the
// keymap with the colour, label and picture it was given (keyLook, ADR 0094,
// 0095). What Print and the picture are made from (PrintHost.tsx, ADR 0096).

import { decorationAt } from "../../model/decorations";
import type { KeyView } from "../../model/keyboard";
import { useFaceContext } from "../shared/keyface/useFaceContext";
import { keyLook } from "../shared/keyface/keyLook";
import { KeyboardCanvas } from "../shared/KeyboardCanvas";
import type { KeyDecor } from "../shared/canvas/decor";
import { usePreference, PREFERENCES } from "../shared/preferences";
import { useWorkbench } from "../shared/state";
import { useKeyText } from "../shared/useKeyText";

export function LayerSheet({ layer }: { layer: number }) {
  const { bundle, state } = useWorkbench();
  const face = useFaceContext();
  const keyText = useKeyText();
  const shiftedEverywhere = usePreference(PREFERENCES.shiftedCharacters) === "all";
  const cols = bundle.caps.num_cols;
  const keys = state.want.layers[layer];
  const decorFor = (key: KeyView): KeyDecor => {
    const offset = key.row * cols + key.col;
    return keyLook({
      action: keys?.[offset],
      boardLabel: key.label,
      decoration: decorationAt(state.notes.decorations, layer, offset),
      morse: state.want.morse,
      face,
      shifted: shiftedEverywhere || layer === 0,
    });
  };
  return (
    <section className="layer-sheet">
      <h1 className="layer-sheet-title">{keyText.layer(layer)}</h1>
      <KeyboardCanvas model={bundle.model} decorFor={decorFor} interactive={false} className="layer-sheet-board" />
    </section>
  );
}
