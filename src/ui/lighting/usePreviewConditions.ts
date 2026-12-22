// The conditions the board can be shown under: what the lights in use ask
// about, and the locks where lights can follow a condition at all.

import { conditionsOffered, conditionsUsed } from "../../model/lighting/preview-conditions";
import { useWorkbench } from "../state";
import { useCapabilities } from "../use-capabilities";

export function usePreviewConditions() {
  const { state } = useWorkbench();
  const capabilities = useCapabilities();
  const used = conditionsUsed(state.want.runtimeConditionalScenes, state.reports.lighting.conditionalScenes);
  return { used, offered: conditionsOffered(used, capabilities.has("lighting.rules")) };
}
