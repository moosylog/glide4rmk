// "Remove my effect": erases RGB Studio's effect program from the keyboard, one
// Undo step. Where Custom is the running effect, the keyboard's first other
// effect takes its place, so the lights do not go dark. Shown with the line on
// what Custom runs (the Lights panel) and under Run (RGB Studio).

import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { inDraft } from "../../model/link-state";
import { Button } from "../shared/kit";
import { effectLabel } from "../lighting/effectLabel";
import { showToast } from "../shared/messages/store";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useCapabilities } from "../shared/use-capabilities";
import { effectProgramOf, extensionOf } from "../../workbench/wanted";

export function RemoveEffect() {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const runsPrograms = useCapabilities().has("lighting.program");
  if (!runsPrograms || !effectProgramOf(state)?.length) return null;

  const names = bundle.extensionEffectNames;
  const custom = names.indexOf(PROGRAM_EFFECT);
  const instead = names.findIndex((name) => name !== PROGRAM_EFFECT);
  if (custom < 0 || instead < 0) return null;

  const remove = async () => {
    const playing = extensionOf(state)?.state.effect === custom;
    const result = await io.apply("remove_effect_program", { effect: custom, instead });
    if (result.ok) {
      const done = inDraft(state)
        ? term("studio.removedDraft")
        : playing
          ? term("studio.removed", { effect: effectLabel(term, names[instead]) })
          : term("studio.removedQuiet");
      showToast(done, { tone: "ok" });
    } else if (!result.guarded) showToast(`Nothing was removed: ${result.message}`, { tone: "danger" });
  };

  return (
    <Button variant="outline" className="self-start px-2.5 py-1 text-small" data-remove-effect onClick={() => void remove()}>
      {term("studio.remove")}
    </Button>
  );
}
