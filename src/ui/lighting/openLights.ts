// The way to Lights from anywhere: the Keymap, its board on Lights, the panel on
// one of its tabs. The key's tab is asked for from the key editor, on the Keymap
// already, so the selection stays. Any other tab shows the Keymap afresh, which
// drops the selection: it would otherwise bring the key's tab up.

import { lightView } from "../keymap/lightView";
import { closeProperties } from "../properties/store";
import type { LightsTab } from "../../workbench/properties-tabs";
import type { useWorkbench } from "../state";

export function openLights(dispatch: ReturnType<typeof useWorkbench>["dispatch"], tab: LightsTab = "all"): void {
  closeProperties();
  if (tab !== "key") dispatch({ type: "show", mode: "keymap" });
  lightView.setBoard(true);
  lightView.setTab(tab);
}
