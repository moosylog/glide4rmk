// The Lights panel's Status tab: what the chosen keys show of the keyboard's
// state (Caps Lock, the battery …), "Show as if", the status lights set on the
// layer shown and the ready-made setups in Flows. A click on a row chooses its
// key. The rules behind them and the built-in lights are closed at the bottom.

import { keyPlaceName } from "../../model/key-address";
import { effectColor } from "./decor";
import { statusLightLeds, statusLightOf } from "../../model/lighting/status-light";
import { KeyLightFields, showsLabel, StatusShows } from "../keymap/KeyLightFields";
import { PaintTools } from "../keymap/PaintTools";
import { useLightChoice } from "../keymap/useLightChoice";
import { useTryOut } from "../keymap/useTryOut";
import { TrashIcon } from "../icons";
import { Button, SectionLabel } from "../kit";
import { layerName } from "../layer-names";
import { showToast } from "../messages/store";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useCapabilities } from "../use-capabilities";
import { layerMetadataOf } from "../../workbench/wanted";
import { ConditionalRulesPanel } from "./ConditionalRulesPanel";
import { FirmwareRulesPanel } from "./FirmwareRulesPanel";
import { ShowAsIf } from "./ShowAsIf";
import { usePreviewConditions } from "./usePreviewConditions";
import { StatusSetupsInFlows } from "./StatusSetupsInFlows";

export function LightsStatusTab({ ledId }: { ledId?: number }) {
  const { bundle, state, dispatch } = useWorkbench();
  const term = useTerms();
  const { lights, leds, current, count, unusable, hint, choose, onTyping } = useLightChoice(ledId);
  const capabilities = useCapabilities();
  const status = current.kind !== "color" && current.kind !== "off" && current.kind !== "below" ? current : null;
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
      {lights.writable && lights.statusLights && !tryOut.on && (
        <div className="flex flex-col gap-3" data-status-shows>
          <div className="flex flex-wrap items-center gap-2">
            <PaintTools light={status} />
            {hint && hint !== "lights.pickKey" && <span className="text-small text-accent">{term(hint)}</span>}
          </div>
          <fieldset disabled={unusable} className={unusable ? "flex min-w-0 flex-col gap-3 opacity-50" : "flex min-w-0 flex-col gap-3"}>
            {status ? (
              <KeyLightFields key={`status:${layer}:${leds.join()}`} light={status} lights={lights} keys={count} onChange={choose} onTyping={onTyping} />
            ) : (
              <StatusShows light={null} lights={lights} keys={count} onChange={choose} />
            )}
          </fieldset>
        </div>
      )}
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
                onClick={() => dispatch({ type: "select", selection: { type: "key", row: key.row, col: key.col } })}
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
      {capabilities.has("lighting.rules") && (
        <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-rules>
          <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.statusRules")}</summary>
          <div className="mt-2">
            <ConditionalRulesPanel />
          </div>
        </details>
      )}
      {capabilities.has("lighting.compiled") && <FirmwareRulesPanel />}
    </div>
  );
}
