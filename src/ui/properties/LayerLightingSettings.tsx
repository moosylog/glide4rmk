// How layers light up, under Lights, Advanced (ADR 0068):
// whether only the top layer lights or every active one (top wins), and which
// layers wake the lights while they are off. Lights a pre-scene GLIDE4RMK kept
// in this browser can be added to the layout (into the draft).

import { useState } from "react";
import type { LightingLayerPolicy } from "../../model/lighting-types";
import { SETTING_KEYS, readSetting } from "../shared/settings";
import { layerName } from "../shared/layer-names";
import { useBusy, useWorkbench } from "../shared/state";
import { useCapabilities, useCapability } from "../shared/use-capabilities";
import { Button, Segmented } from "../shared/kit";
import { cx } from "../shared/cx";
import { maskHasLayer, setLayerInMask } from "../../model/lighting/wake-layers";
import type { LightingOverlayCell } from "../../model/lighting-types";
import { layerMetadataOf, lightingControlsOf, outputModeOf, scenePolicyOf } from "../../workbench/wanted";
import { useTerms, type TermId } from "../shared/terms";

const POLICIES: Array<{ id: LightingLayerPolicy; label: TermId; hint: TermId }> = [
  { id: "EffectiveOnly", label: "rgb.policyTop", hint: "rgb.policyTopHint" },
  { id: "ActiveStack", label: "rgb.policyStack", hint: "rgb.policyStackHint" },
];

/** What a pre-scene GLIDE4RMK kept in this browser: each layer's lights. */
function localPresets(serial: string): Record<number, { cells: LightingOverlayCell[] }> {
  try {
    const raw = readSetting(SETTING_KEYS.layerLighting(serial));
    return raw ? ((JSON.parse(raw) as { presets?: Record<number, { cells: LightingOverlayCell[] }> }).presets ?? {}) : {};
  } catch {
    return {};
  }
}

export function LayerLightingSettings() {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const busy = useBusy();
  const scenes = useCapability("lighting.scenes");
  const wakes = useCapabilities().has("lighting.output");
  const serial = bundle.info.serial_number;
  const [kept, setKept] = useState(() => localPresets(serial));
  if (!scenes) return null;

  const numLayers = bundle.caps.num_layers;
  const wakeLayers = outputModeOf(state)?.wake_layers ?? lightingControlsOf(state).wake_layers;
  const keptLayers = Object.keys(kept).map(Number).filter((layer) => layer >= 0 && layer < numLayers);

  /** Each kept layer's lights replace that layer's, in the draft; the browser keeps its copy. */
  const copyKept = () => {
    for (const layer of keptLayers) {
      const cells = kept[layer].cells.map((cell) => ({ ...cell, ttl_ms: undefined }));
      void io.setLayerLights(layer, cells);
    }
    setKept({});
  };

  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="text-small text-faint">{term("rgb.layerPolicy")}</div>
        <Segmented
          layout="fit"
          className="mt-1 w-fit max-w-full"
          items={POLICIES.map((policy) => ({ value: policy.id, label: term(policy.label), title: term(policy.hint), disabled: busy.lightingBusy }))}
          value={scenePolicyOf(state)}
          onChange={(policy) => io.setScenePolicy(policy)}
        />
      </div>
      {wakes && (
        <div>
          <div className="text-small text-faint">{term("rgb.wakeLayers")}</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {Array.from({ length: numLayers }, (_, layer) => {
              const on = maskHasLayer(wakeLayers, layer);
              return (
                <button
                  key={layer}
                  type="button"
                  aria-pressed={on}
                  disabled={busy.lightingBusy}
                  onClick={() => io.setWakeLayers(setLayerInMask(wakeLayers, layer, !on))}
                  className={cx(
                    "h-7 cursor-pointer rounded-md border px-2 text-small transition-colors disabled:cursor-not-allowed",
                    on ? "border-accent bg-accent-dim text-accent" : "border-line bg-raised text-mute hover:border-line-strong",
                  )}
                >
                  {layerName(layerMetadataOf(state), layer)}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {keptLayers.length > 0 && (
        <Button variant="outline" className="self-start py-1" disabled={busy.lightingBusy} onClick={copyKept}>
          Add the lights kept in this browser for {keptLayers.length} layer{keptLayers.length === 1 ? "" : "s"}
        </Button>
      )}
    </div>
  );
}
