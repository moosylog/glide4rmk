// The key palette as the color field takes it: your Background and Color
// colors, and changing one on every key of every layer, one Undo step.

import { keyPalette } from "../../model/color-palette";
import { KEY_COLOR_PRESETS } from "../../model/decorations";
import type { ColorPaletteView } from "../color/ColorChoice";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";

export function useKeyColors(): ColorPaletteView {
  const { state, io } = useWorkbench();
  const term = useTerms();
  const palette = keyPalette(state.notes.decorations);
  return {
    yours: palette.used(KEY_COLOR_PRESETS),
    usage: palette.usage,
    applyLabel: term("appearance.apply"),
    recolor(from, to) {
      const { count, change } = palette.recolor(from, to);
      if (count) io.setNotes({ decorations: change });
      return count;
    },
  };
}
