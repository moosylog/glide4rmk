// The panel's one list of tabs: the key tabs, and the light tabs this keyboard
// or file has something for.

import { KEY_TABS, type EditorTab } from "../shared/editorTabs";
import { useCapabilities } from "../shared/use-capabilities";
import { useLightsBoard } from "./useLightsBoard";

export function useEditorTabs(): readonly EditorTab[] {
  const capabilities = useCapabilities();
  const { hasLights } = useLightsBoard();
  if (!hasLights) return KEY_TABS;
  const effects = capabilities.has("lighting.extension") || capabilities.has("lighting.state") || capabilities.has("lighting.program");
  const status = capabilities.has("lighting.rules") || capabilities.has("lighting.compiled");
  return [...KEY_TABS, ...(effects ? (["all"] as const) : []), "key", ...(status ? (["status"] as const) : [])];
}
