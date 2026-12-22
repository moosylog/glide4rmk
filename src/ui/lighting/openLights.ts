// The way to Lights from anywhere: the Keymap, its board on Lights, the panel on
// one of its tabs. The Keymap is shown afresh, which drops the selection: it
// would otherwise bring the Key colors tab up.

import { lightView } from "../keymap/lightView";
import { closeProperties } from "../properties/store";
import type { LightsTab } from "../../workbench/properties-tabs";
import type { useWorkbench } from "../state";

export function openLights(dispatch: ReturnType<typeof useWorkbench>["dispatch"], tab: LightsTab = "all"): void {
  closeProperties();
  dispatch({ type: "show", mode: "keymap" });
  lightView.setBoard(true);
  lightView.setTab(tab);
}
