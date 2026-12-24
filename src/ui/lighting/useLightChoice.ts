// What the Lights panel's Key colors and Status tabs share: the keys chosen,
// the light the lead one has (or Paint gives), and giving them another. With
// several keys selected a choice gives them all the same light, as one change
// and one undo step.

import { buildEffect } from "../../model/lighting/effect";
import { sameLight, type KeyLight } from "../../model/lighting/key-light";
import { ledsOf, selectedKeys } from "../../model/key-selection";
import { showToast } from "../shared/messages/store";
import { useWorkbench } from "../shared/state";
import { lightView, useLightView } from "./lightView";
import { useKeyLights } from "./useKeyLights";

export function useLightChoice(ledId: number | undefined) {
  const { bundle, state } = useWorkbench();
  const view = useLightView();
  const lights = useKeyLights();

  const keys = selectedKeys(state.view.selection);
  const leds = keys.length > 1 ? ledsOf(bundle.model.keys, keys) : ledId === undefined ? [] : [ledId];
  const lead = ledId ?? leds.at(-1);
  const current: KeyLight = view.brush ?? (lead === undefined ? { kind: "below" } : lights.lightOf(lead));
  const unusable = leds.length === 0 && !view.brush;
  const hint = view.brush ? ("lights.paintHint" as const) : view.selecting ? ("lights.selectHint" as const) : unusable ? (keys.length ? ("lights.noLed" as const) : ("lights.pickKey" as const)) : null;

  const choose = async (light: KeyLight) => {
    if (view.brush) return lightView.setBrush(light);
    if (!leds.some((led) => !sameLight(light, lights.lightOf(led)))) return;
    const result = await lights.set(light, leds);
    if (result.ok) return;
    lightView.setUnapplied({ typed: undefined });
    if (!result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
  };

  /** A timing as it is typed: the board shows it before it settles. */
  const preview = (light: KeyLight) => {
    if (light.kind !== "color") return;
    lightView.setUnapplied({ typed: { base: state.want, leds, effect: buildEffect(light.effect, light.color, light.timing) } });
  };

  return {
    lights,
    keys,
    leds,
    lead,
    current,
    /** How many keys get the light: a bar is several keys; a brush is one light, given to one key after another. */
    count: view.brush ? 1 : leds.length,
    unusable,
    hint,
    choose,
    onTyping: view.brush ? lightView.setBrush : preview,
  };
}
