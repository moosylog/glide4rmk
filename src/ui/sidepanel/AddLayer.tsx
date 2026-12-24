// "+ Add layer" under the layer list: an empty layer after the last one, shown
// and ready to be named. The work is the add_layer operation, as a Flow's.

import { useBusy, useWorkbench } from "../shared/state";
import { showToast } from "../shared/messages/store";
import { Button } from "../shared/kit";
import { useTerms } from "../shared/terms";
import { layerMetadataOf } from "../../workbench/wanted";

export function AddLayer({ onAdded }: { onAdded: (layer: number, name: string) => void }) {
  const { state, dispatch, io } = useWorkbench();
  const busy = useBusy();
  const term = useTerms();
  const slots = layerMetadataOf(state);
  // A keyboard that stores no layer names has a fixed set of layers.
  if (!slots) return null;
  const free = slots.findIndex((slot) => !slot.occupied);
  const after = slots.findLastIndex((slot) => slot.occupied);

  const add = async () => {
    const taken = new Set(slots.filter((slot) => slot.occupied).map((slot) => slot.name));
    let number = free;
    while (taken.has(`Layer ${number}`)) number++;
    const name = `Layer ${number}`;
    const result = await io.apply("add_layer", { name, after });
    if (!result.ok) {
      if (!result.guarded) showToast(term("layers.notAdded", { why: result.message }), { tone: "danger" });
      return;
    }
    dispatch({ type: "show", layer: after + 1 });
    onAdded(after + 1, name);
  };

  return (
    <Button
      data-testid="add-layer"
      onClick={() => void add()}
      disabled={free < 0 || busy.layerBusy}
      reason={free < 0 ? term("layers.full", { max: slots.length }) : term("layers.busy")}
      className="w-full border-dashed border-accent-deep py-2 font-semibold text-accent"
    >
      {term("layers.add")}
    </Button>
  );
}
