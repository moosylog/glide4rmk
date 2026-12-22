// Whether the board has a Keys | Lights switch (a keyboard with lighting), and
// whether it is on Lights.

import { useLightView } from "../keymap/lightView";
import { hasLighting } from "../../workbench/properties-tabs";
import { useCapabilities } from "../use-capabilities";

export function useLightsBoard() {
  const capabilities = useCapabilities();
  const { board } = useLightView();
  const hasLights = hasLighting((id) => capabilities.has(id));
  return { hasLights, lightsBoard: hasLights && board };
}
