// Escape as the way back under Lights. A window, a menu or a field that is being
// typed in has Escape for itself.

import { useEffect } from "react";
import { isTextEditingTarget } from "../keymap/clipboardShortcut";

export function useEscape(back: (() => void) | null) {
  useEffect(() => {
    if (!back) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || isTextEditingTarget(event.target)) return;
      if (document.querySelector("[role=dialog], [role=menu]")) return;
      back();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [back]);
}
