// The canvas's how-to hint. Touch screens only: a long press and a drag are not
// found by looking, while a mouse has the key editor's own "Click a key" line.
// Dismissing it is remembered in this browser.

import { useSyncExternalStore } from "react";
import { createSetting, SETTING_KEYS } from "../shared/settings";
import { touchScreen } from "../shared/use-phone";

export const hintDismissed = createSetting(SETTING_KEYS.canvasHintDismissed, (raw) => raw === "1", (value) => (value ? "1" : "0"));

/** Whether the hint is to be shown. */
export function useCanvasHint(): boolean {
  const dismissed = useSyncExternalStore(hintDismissed.subscribe, hintDismissed.get, hintDismissed.get);
  return !dismissed && touchScreen();
}
