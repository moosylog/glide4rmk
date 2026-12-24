// Taking the person to a place a report names (workbench/usage.ts' SiteTarget):
// a key in the keymap, on its layer and selected; a combo, open in the keymap;
// a fork, in its editor. Shared by the behavior rows and the layer rows.

import { useWorkbench } from "../shared/state";
import type { SiteTarget } from "../../workbench/usage";
import { openBehaviorEditor } from "./editor/store";

export function useGoToSite(): (target: SiteTarget | null) => void {
  const { dispatch } = useWorkbench();
  return (target) => {
    if (!target) return;
    if (target.kind === "cell") {
      // The section first: changing it clears the selection.
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "show", layer: target.layer });
      dispatch({ type: "select", selection: { type: "key", row: target.row, col: target.col } });
    } else if (target.kind === "combo") {
      dispatch({ type: "show", mode: "keymap" });
      dispatch({ type: "select", selection: { type: "combo", index: target.index } });
    } else {
      openBehaviorEditor("forks", target.index);
    }
  };
}
