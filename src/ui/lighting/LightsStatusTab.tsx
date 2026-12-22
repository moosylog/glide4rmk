// The Lights panel's Status tab: the status lights set on the layer shown, each
// with its key and what it shows, and the ready-made setups in Flows. A status
// light is set on the Key tab, as any light of a key; a click on a row chooses
// its key, which opens that tab. The rules behind them are under Advanced.

import { keyPlaceName } from "../../model/key-address";
import { effectColor } from "./decor";
import { statusLightLeds, statusLightOf } from "../../model/lighting/status-light";
import { showsLabel } from "../keymap/KeyLightFields";
import { lightView } from "../keymap/lightView";
import { useKeyLights } from "../keymap/useKeyLights";
import { useTryOut } from "../keymap/useTryOut";
import { TrashIcon } from "../icons";
import { Button, SectionLabel } from "../kit";
import { layerName } from "../layer-names";
import { showToast } from "../messages/store";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { layerMetadataOf } from "../../workbench/wanted";
import { ShowAsIf } from "./ShowAsIf";
import { usePreviewConditions } from "./usePreviewConditions";
import { StatusSetupsInFlows } from "./StatusSetupsInFlows";

export function LightsStatusTab() {
  const { bundle, state, dispatch } = useWorkbench();
  const term = useTerms();
  const lights = useKeyLights();
  const tryOut = useTryOut();
  const { offered } = usePreviewConditions();
  const layer = state.view.uiLayer;
  const name = layerName(layerMetadataOf(state), layer);
  const rules = state.want.runtimeConditionalScenes;
  const set = statusLightLeds(rules, layer).flatMap((led) => {
    const key = bundle.model.keys.find((each) => each.ledId === led);
    const light = statusLightOf(rules, layer, led);
    return key && light ? [{ led, key, light }] : [];
  });

  const remove = async (led: number) => {
    const result = await lights.set({ kind: "below" }, [led]);
    if (!result.ok && !result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
  };

  return (
    <div className="flex flex-col gap-4" data-lights-status>
      {tryOut.on && <p className="text-small text-warn">{term("lights.tryingOut")}</p>}
      {lights.writable && <p className="text-small text-mute">{term("lights.statusHint")}</p>}
      <ShowAsIf conditions={offered} />
      <div>
        <SectionLabel>{term("lights.statusOn", { layer: name })}</SectionLabel>
        {set.length === 0 && <p className="mt-1 text-small text-faint">{term("lights.statusNone", { layer: name })}</p>}
        <ul className="mt-2 flex max-w-md flex-col gap-1">
          {set.map(({ led, key, light }) => (
            <li key={led} className="flex items-center gap-1">
              <button
                type="button"
                data-status-row={led}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-line-soft bg-well px-3 py-1.5 text-left text-small hover:border-line-strong"
                onClick={() => {
                  lightView.setTab("key");
                  dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } });
                }}
              >
                {(light.kind === "lock" || light.kind === "battery") && (
                  <span className="size-2.5 shrink-0 rounded-sm" style={{ background: effectColor({ Solid: { color: light.kind === "lock" ? light.on : light.above } }) }} />
                )}
                <span className="min-w-0 flex-1 truncate text-ink">{keyPlaceName(key)}</span>
                <span className="shrink-0 text-mute">{showsLabel(light, term)}</span>
              </button>
              {lights.writable && !tryOut.on && (
                <Button variant="ghost" className="px-2 py-1" title={term("lights.statusRemove", { key: keyPlaceName(key) })} aria-label={term("lights.statusRemove", { key: keyPlaceName(key) })} onClick={() => void remove(led)}>
                  <TrashIcon size={12} />
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>
      <StatusSetupsInFlows />
      {rules.length > 0 && (
        <Button variant="outline" className="self-start px-2.5 py-1 text-small" onClick={() => lightView.setTab("advanced")}>
          {term("lights.statusRules")} →
        </Button>
      )}
    </div>
  );
}
