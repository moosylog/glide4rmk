// Whether the board has a Keys | Lights switch (a keyboard with LEDs), and
// whether it is on Lights.

import { useLightView } from "../keymap/lightView";
import { useWorkbench } from "../state";
import { useCapabilities } from "../use-capabilities";

export function useLightsBoard() {
  const { bundle } = useWorkbench();
  const capabilities = useCapabilities();
  const { board } = useLightView();
  const hasLights = capabilities.has("lighting.state") && bundle.model.keys.some((key) => key.ledId !== undefined);
  return { hasLights, lightsBoard: hasLights && board };
}
