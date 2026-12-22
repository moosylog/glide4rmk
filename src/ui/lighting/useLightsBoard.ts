// Whether the keyboard has lighting, and whether a light tab is open, so the
// board shows its lights.

import { useLightView } from "../keymap/lightView";
import { hasLighting } from "../../workbench/properties-tabs";
import { useCapabilities } from "../use-capabilities";

export function useLightsBoard() {
  const capabilities = useCapabilities();
  const { board } = useLightView();
  const hasLights = hasLighting((id) => capabilities.has(id));
  return { hasLights, lightsBoard: hasLights && board };
}
