// What can be done to one layer's key lights: clear them (clear_scene_cells on
// that layer; status lights stay) or copy them to another layer
// (copy_layer_lights). Each is one operation, one Undo step, judged by Guard;
// its message says where it went. The layer list's ⋮ menu offers both
// (sidepanel/useLayerLightsMenu.tsx); the Colors tab clears the lights left on a
// slot the list does not show (properties/LayerLightsSection.tsx).

import { useBusy, useWorkbench } from "../shared/state";
import { useCapability } from "../shared/use-capabilities";
import { useTerms } from "../shared/terms";
import { layerName } from "../shared/layer-names";
import { askConfirm, showToast } from "../shared/messages/store";
import type { ChangeDestination, IoWriteResult } from "../../workbench";
import { sceneBudget } from "../../model/lighting/scene-budget";
import { occupiedLayers } from "../../model/layer-names";
import { layerMetadataOf } from "../../workbench/wanted";
import { whereItWent } from "./whereItGoes";

export function useLayerLights() {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const busy = useBusy().lightingBusy;
  const scenes = useCapability("lighting.scenes");

  const metadata = layerMetadataOf(state);
  const budget = scenes ? sceneBudget(state.want.scenes, scenes.slots, scenes.styles) : null;
  const countOf = (layer: number) => budget?.layers.find((entry) => entry.layer === layer)?.cells ?? 0;
  const nameOf = (layer: number) => layerName(metadata, layer);
  /** The slots the layer list shows. */
  const listed = occupiedLayers(metadata, bundle.caps.num_layers);

  const said = (result: IoWriteResult, done: (went: ChangeDestination) => string) => {
    if (result.ok) showToast(done(result.went), { tone: "ok" });
    else if (!result.guarded) showToast(`Nothing changed: ${result.message}`, { tone: "danger" });
  };

  const clear = async (layer: number) => {
    const yes = await askConfirm({
      title: term("rgb.clearLayerAsk", { layer: nameOf(layer) }),
      body: term("rgb.clearLayerBody", { count: countOf(layer) }),
      confirmLabel: term("rgb.clearLightsConfirm"),
      danger: true,
    });
    if (!yes) return;
    const result = await io.apply("clear_scene_cells", { layers: [layer] });
    said(result, (went) => term("rgb.cleared", { what: nameOf(layer), where: term(whereItWent(went)) }));
  };

  const copy = async (from: number, to: number) => {
    const replaced = countOf(to);
    if (replaced > 0) {
      const yes = await askConfirm({
        title: term("rgb.copyAsk", { to: nameOf(to) }),
        body: term("rgb.copyBody", { to: nameOf(to), from: nameOf(from), count: replaced }),
        confirmLabel: "Replace",
        danger: true,
      });
      if (!yes) return;
    }
    const result = await io.apply("copy_layer_lights", { from, to });
    said(result, (went) => term("rgb.copied", { from: nameOf(from), to: nameOf(to), where: term(whereItWent(went)) }));
  };

  return { budget, metadata, listed, countOf, nameOf, busy, clear, copy };
}
