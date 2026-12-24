// Arrow keys walk the selection from key to key on the canvas, as in GLIDE;
// Shift with an arrow adds the next key. Never while typing in a field or using
// a control that takes arrows itself (a slider, a menu, a set of choices).

import { useEffect, useRef } from "react";
import { selectionStepped, type Direction } from "../../model/key-selection";
import { useWorkbench } from "../shared/state";
import { isTextEditingTarget } from "../shared/text-editing";

const ARROWS: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/** Controls that move with arrows themselves. */
const OWN_ARROWS = "[role=slider], [role=radiogroup], [role=menu], [role=listbox], [role=tablist], [role=dialog]";

/** Whether an arrow on `target` is the canvas's to walk with. */
function walksSelection(target: EventTarget | null): boolean {
  if (isTextEditingTarget(target)) return false;
  const element = target as { closest?: (selector: string) => unknown } | null;
  return !element?.closest?.(OWN_ARROWS);
}

export function useArrowKeys() {
  const { bundle, state, dispatch } = useWorkbench();
  const selection = useRef(state.view.selection);
  selection.current = state.view.selection;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = ARROWS[event.key];
      if (!direction || event.ctrlKey || event.metaKey || event.altKey || !walksSelection(event.target)) return;
      if (selection.current !== null && selection.current.type !== "key") return;
      // On a focused key with nothing selected, the arrows only move the focus.
      if (selection.current === null && (event.target as Element | null)?.closest?.("[data-key]")) return;
      event.preventDefault();
      const next = selectionStepped(selection.current, bundle.model.keys, direction, event.shiftKey);
      if (next !== selection.current) dispatch({ type: "select", selection: next });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bundle.model.keys, dispatch]);
}
