// Escape as the way back under Lights, and as the end of a key's move. A window,
// a menu or a field that is being typed in has Escape for itself.

import { useEffect } from "react";
import { isTextEditingTarget } from "../keymap/clipboardShortcut";

const WINDOW_OR_MENU = "[role=dialog], dialog[open], [role=menu]";
/** Fields that take no text, so Escape means nothing to them. */
const NO_TEXT = "input:is([type=range], [type=checkbox], [type=radio])";

/** `first`: before every other Escape, which then does nothing, and from a slider or a checkbox too. */
export function useEscape(back: (() => void) | null, { first = false }: { first?: boolean } = {}) {
  useEffect(() => {
    if (!back) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isTextEditingTarget(event.target) && !(first && (event.target as Element).matches(NO_TEXT))) return;
      if (document.querySelector(WINDOW_OR_MENU)) return;
      if (first) event.preventDefault();
      back();
    };
    window.addEventListener("keydown", onKeyDown, first);
    return () => window.removeEventListener("keydown", onKeyDown, first);
  }, [back, first]);
}
