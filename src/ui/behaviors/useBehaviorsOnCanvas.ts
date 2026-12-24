// The behaviors' part of the keymap's canvas (ui/shared/canvas/part.ts): the keys that
// use the behavior whose row is hovered, on the layer shown (hoveredBehavior.ts).

import { useMemo } from "react";
import type { CanvasPart } from "../shared/canvas/part";
import { useWorkbench } from "../shared/state";
import { keysOnLayer, useHoveredBehavior } from "./hoveredBehavior";

export function useBehaviorsOnCanvas(): CanvasPart {
  const { state } = useWorkbench();
  const hovered = useHoveredBehavior();
  const used = useMemo(() => (hovered ? keysOnLayer(hovered.places, state.view.uiLayer) : null), [hovered, state.view.uiLayer]);
  return { look: used ? (key) => ({ usedBy: used.has(`${key.row},${key.col}`) }) : undefined };
}
