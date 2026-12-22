// The tabs of the panel below the keyboard (EditorPanel.tsx), in one row: what
// a key does (GLIDE's Pick Key, Switch Layer, Other Behaviors), then how the
// keyboard looks (Key appearance and the three light tabs, ADR 0113).

/** The last three are the Lights panel's own (ui/lighting/LightsEditor.tsx). */
export type EditorTab = "pick" | "layer" | "behaviors" | "appearance" | "all" | "key" | "status";

export type KeyTab = Extract<EditorTab, "pick" | "layer" | "behaviors" | "appearance">;

/** The tabs a key or combo editor fills itself. */
export const KEY_TABS: readonly KeyTab[] = ["pick", "layer", "behaviors", "appearance"];

/** The tabs about what a key does; the line in the row stands after them. */
export const ACTION_TABS: readonly EditorTab[] = ["pick", "layer", "behaviors"];

export const isKeyTab = (tab: EditorTab): tab is KeyTab => (KEY_TABS as readonly EditorTab[]).includes(tab);
