// The canvas's how-to hint. Touch screens only: a long press and a drag are not
// found by looking, while a mouse has the key editor's own "Click a key" line.
// Dismissing it is remembered in this browser.

import { useSyncExternalStore } from "react";
import { createSetting, SETTING_KEYS } from "../settings";

export const hintDismissed = createSetting(SETTING_KEYS.canvasHintDismissed, (raw) => raw === "1", (value) => (value ? "1" : "0"));

/** Whether the main pointer is a finger (no matchMedia, as in tests: a mouse). */
function touchScreen(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
}

/** Whether the hint is to be shown. */
export function useCanvasHint(): boolean {
  const dismissed = useSyncExternalStore(hintDismissed.subscribe, hintDismissed.get, hintDismissed.get);
  return !dismissed && touchScreen();
}
