// The tabs of the panel below the keyboard (EditorPanel.tsx), in GLIDE's order:
// Pick Key, Switch Layer, Other Behaviors, then Key lighting and Appearance.

import { useCapabilities } from "../use-capabilities";

/** The last four are the Lights panel's own (ui/lighting/LightsEditor.tsx). */
export type EditorTab = "pick" | "layer" | "behaviors" | "lighting" | "appearance" | "all" | "key" | "status" | "advanced";

/** The tabs a panel offers; Key lighting only for a key on a board with layer lighting. */
export function useEditorTabs(withLighting: boolean): EditorTab[] {
  const capabilities = useCapabilities();
  // Key lighting is the way to Lights with that key.
  const lighting = withLighting && (capabilities.has("lighting.scenes") || capabilities.has("lighting.compiled"));
  return lighting ? ["pick", "layer", "behaviors", "lighting", "appearance"] : ["pick", "layer", "behaviors", "appearance"];
}
