// The colors of a palette as a strip beside its name, sampled from the
// firmware's Gradient effect, which paints the palette down the board.

import { useMemo } from "react";
import { cssRgb } from "../../model/lighting/color";
import { useEffectEngine } from "./useEffectEngine";

/** Sample points down a board 64 high, as x, y pairs. */
const STEPS = 17;
const POINTS = Int32Array.from({ length: STEPS * 2 }, (_, index) => (index % 2 === 0 ? 112 : ((index - 1) / 2) * 4));

export function PaletteStrip({ name }: { name: string }) {
  const { engine } = useEffectEngine();
  const gradient = useMemo(() => {
    const palette = engine?.palettes.indexOf(name) ?? -1;
    const effect = engine?.effects.indexOf("Gradient") ?? -1;
    if (!engine || palette < 0 || effect < 0) return null;
    const board = engine.board(POINTS, effect, -1);
    const frame = board.frame(0, palette, 255, 128);
    board.free();
    const stops = Array.from({ length: STEPS }, (_, step) => {
      const [r, g, b] = frame.subarray(step * 3, step * 3 + 3);
      return cssRgb({ r, g, b });
    });
    return `linear-gradient(to right, ${stops.join(", ")})`;
  }, [engine, name]);
  if (!gradient) return null;
  return <span aria-hidden data-palette-strip className="h-2.5 min-w-10 flex-1 rounded-full border border-line" style={{ background: gradient }} />;
}
