// What lighting's part of the canvas reads of the workbench, on the layer
// shown: the lights the board shows, the ones not sent yet, and the Status
// cards that have a light.

import { useMemo } from "react";
import { stagedBetween } from "../../model/lighting/compare";
import { cardsOnLayer } from "../../model/lighting/status-cards";
import { lightingBaseFor, lightingDraftFor } from "../../workbench";
import { lightsShown } from "../../workbench/lights-shown";
import type { LightView } from "../keymap/lightView";
import { useWorkbench } from "../state";

export function useCanvasLights(light: LightView, lightsBoard: boolean) {
  const { state } = useWorkbench();
  const layer = state.view.uiLayer;
  const rules = state.want.runtimeConditionalScenes;
  // The open tab's lights (workbench/lights-shown.ts); null on the key tabs.
  const shown = useMemo(
    () => (lightsBoard ? lightsShown(state, { layer, tab: light.tab, unapplied: light.unapplied }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lightsBoard, state.want, state.reports, layer, light.tab, light.unapplied],
  );
  // Lights are seen and set on the light tabs only: the key tabs mark none.
  const unsent = useMemo(
    () => (light.open ? stagedBetween(lightingDraftFor(state, layer), lightingBaseFor(state, layer)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [light.open, state.want.scenes, state.base.scenes, layer],
  );
  const onStatus = lightsBoard && light.tab === "status";
  const cards = useMemo(() => (onStatus ? cardsOnLayer(rules, layer) : null), [onStatus, rules, layer]);
  return { shown, unsent, cards };
}
