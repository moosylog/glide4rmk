// Whether RGB Studio's line shows (EffectParts.tsx draws it).

import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";

/** Whether the line on Custom shows: while Custom is picked, and while a program is stored at all, so it can always be removed. */
export function useStudioLine(picked: ReadonlyArray<number | undefined>): boolean {
  const { bundle, state } = useWorkbench();
  const runsPrograms = useCapabilities().has("lighting.program");
  const custom = picked.some((effect) => effect !== undefined && bundle.extensionEffectNames[effect] === PROGRAM_EFFECT);
  return runsPrograms && (custom || (state.want.program ?? []).length > 0);
}
