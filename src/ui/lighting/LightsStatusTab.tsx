// The Lights panel's Status tab: the clicked key's status light, then the
// status lights that are set, ready-made setups first. With none set and
// setups on offer, the list is only their button.

import { LED_PRESETS } from "../../model/lighting/color";
import type { KeyLight } from "../../model/lighting/key-light";
import { ledsOf, selectedKeys } from "../../model/key-selection";
import { KeyLightFields } from "../keymap/KeyLightFields";
import { PaintTools } from "../keymap/PaintTools";
import { lightView, useLightView } from "../keymap/lightView";
import { useKeyLights } from "../keymap/useKeyLights";
import { useTryOut } from "../keymap/useTryOut";
import { Button } from "../kit";
import { showToast } from "../messages/store";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useOffer } from "../use-capabilities";
import { ConditionalRulesPanel } from "./ConditionalRulesPanel";
import { StatusSetupsInFlows } from "./StatusSetupsInFlows";

const START: KeyLight = { kind: "lock", lock: "caps_lock", on: LED_PRESETS[0], off: null };
const isStatus = (light: KeyLight) => light.kind !== "off" && light.kind !== "below" && light.kind !== "color";

export function LightsStatusTab({ ledId }: { ledId: number | undefined }) {
  const { bundle, state } = useWorkbench();
  const term = useTerms();
  const view = useLightView();
  const lights = useKeyLights();
  const tryOut = useTryOut();
  const setups = useOffer("lighting.statusSetups").offered;
  const keys = selectedKeys(state.view.selection);
  const leds = keys.length > 1 ? ledsOf(bundle.model.keys, keys) : ledId === undefined ? [] : [ledId];
  const lead = ledId ?? leds.at(-1);
  const current = view.brush ?? (lead === undefined ? undefined : lights.lightOf(lead));
  const listed = state.want.runtimeConditionalScenes.length > 0;

  const choose = async (light: KeyLight) => {
    if (view.brush) return lightView.setBrush(light);
    const result = await lights.set(light, leds);
    if (!result.ok && !result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
  };

  return (
    <div className="flex flex-col gap-4" data-lights-status>
      {tryOut.on && <p className="text-small text-warn">{term("lights.tryingOut")}</p>}
      {lights.writable && !tryOut.on && current && (
        <div className="flex flex-col items-start gap-3 border-b border-line-soft pb-4">
          {isStatus(current) ? (
            <>
              <div className="flex flex-wrap gap-2">
                <PaintTools light={current} />
                <Button variant="outline" className="px-2.5 py-1 text-small" onClick={() => void choose({ kind: "below" })}>
                  {term("keyLight.below")}
                </Button>
              </div>
              <KeyLightFields
                key={`${state.view.uiLayer}:${leds.join()}`}
                light={current}
                lights={lights}
                keys={view.brush ? 1 : leds.length}
                onChange={choose}
                onTyping={view.brush ? lightView.setBrush : undefined}
              />
            </>
          ) : (
            <Button variant="outline" className="px-2.5 py-1 text-small" onClick={() => void choose(START)}>
              {term("keyLight.status")}
            </Button>
          )}
        </div>
      )}
      <StatusSetupsInFlows />
      {(listed || !setups) && <ConditionalRulesPanel />}
    </div>
  );
}
