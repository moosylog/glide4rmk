// Where the key editor sits (Settings).

import { PREFERENCES, usePreference } from "../preferences";

/** Whether the editor sits beside the keyboard (wide screens only). */
export function useEditorBeside(): boolean {
  return usePreference(PREFERENCES.keyEditorSide) === "right";
}
