// The panel under the board: the key editor under Keys, the Lights panel under
// Lights.

import { KeyEditor } from "./keymap/KeyEditor";
import { LightsEditor } from "./lighting/LightsEditor";
import { useLightsBoard } from "./lighting/useLightsBoard";

export function BoardEditor({ size }: { size: number }) {
  return useLightsBoard().lightsBoard ? <LightsEditor size={size} /> : <KeyEditor size={size} />;
}
