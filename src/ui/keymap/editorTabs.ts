// The tabs of the panel below the keyboard (EditorPanel.tsx), in GLIDE's order:
// Pick Key, Switch Layer, Other Behaviors, then Appearance.

/** The last four are the Lights panel's own (ui/lighting/LightsEditor.tsx). */
export type EditorTab = "pick" | "layer" | "behaviors" | "appearance" | "all" | "key" | "status" | "advanced";

/** The tabs a key or combo editor offers. Lights are set under Lights, not here. */
export const KEY_TABS: readonly EditorTab[] = ["pick", "layer", "behaviors", "appearance"];
