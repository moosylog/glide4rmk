// Reading and writing keys' lights on the layer shown, for the Key tab
// and for Paint on the canvas. A light lives in the layer's scene (Off, a
// colour, Layer below) or in the rule table (a status light); setting one is
// the set_key_light operation (ADR 0019), one Undo step; clearing the layer of
// them all is clear_layer_lights. Your
// colours are the light palette (model/color-palette.ts).

import { useMemo } from "react";
import type { LightingRgb8 } from "../../model/lighting-types";
import { hexToRgb, LED_PRESET_HEX, rgbToHex } from "../../model/lighting/color";
import { lightPalette } from "../../model/color-palette";
import type { ColorPaletteView } from "../shared/color/ColorChoice";
import { useApplyLabel } from "../draft/useApplyLabel";
import {
  keyLightOf,
  planLight,
  type KeyLight,
} from "../../model/lighting/key-light";
import { statusLightLeds, statusLightOf } from "../../model/lighting/status-light";
import { detectBarOrder, orderBatteryBar } from "../../model/lighting/status-presets";
import { targetPreviewEffects } from "../../model/lighting/preview";
import { ledNodesOf, lightingDraftFor, type IoWriteResult } from "../../workbench";
import { useWorkbench } from "../shared/state";
import { useCapabilities, useCapability } from "../shared/use-capabilities";
import { bleProfilesOf } from "../../capabilities";

export function useKeyLights() {
  const { bundle, state, io } = useWorkbench();
  const scenes = useCapability("lighting.scenes");
  const rulesTable = useCapability("lighting.rules");
  const capabilities = useCapabilities();
  const layer = state.view.uiLayer;
  const layers = Array.from({ length: bundle.caps.num_layers }, (_, index) => index);
  const draft = lightingDraftFor(state, layer);
  const rules = state.want.runtimeConditionalScenes;
  const preview = useMemo(() => targetPreviewEffects(layer, draft, state.reports.lighting.compiledScenes), [layer, draft, state.reports.lighting.compiledScenes]);
  const storedOf = (led: number): KeyLight => keyLightOf(preview.get(led), statusLightOf(rules, layer, led));

  const nodes = useMemo(() => ledNodesOf(bundle), [bundle]);
  const palette = lightPalette(layers.map((index) => Object.values(lightingDraftFor(state, index))), rules);
  const applyLabel = useApplyLabel();
  /** The light palette as the color field takes it: a change of color is written as every light change is. */
  const colors: ColorPaletteView = {
    yours: palette.used(),
    usage: palette.usage,
    applyLabel,
    recolor(from, to) {
      const { count, change } = palette.recolor(from, to);
      for (const each of change.layers) void io.paintLights(each.layer, each.cells);
      if (change.rules) void io.setRules(change.rules);
      return count;
    },
  };

  /** A battery bar's keys, empty to full: up a column, or right along a row. */
  const fillOrder = (chosen: readonly number[]) => {
    const placed = chosen.flatMap((led) => {
      const key = bundle.model.keys.find((each) => each.ledId === led);
      return key ? [{ ledId: led, x: key.shape.rect.x, y: key.shape.rect.y }] : [];
    });
    return orderBatteryBar(placed, detectBarOrder(placed));
  };

  return {
    /** The firmware can store a layer's lighting; without it lights can only be read. */
    writable: scenes !== undefined,
    /** Status lights need the firmware's rule table. */
    statusLights: rulesTable !== undefined,
    /** How many Bluetooth profiles a profile's status light can show; none without Bluetooth
     *  or rules that can ask about it. */
    bleProfiles: capabilities.has("lighting.rules.connection") ? bleProfilesOf(capabilities) : 0,
    /** A light can show whether RGB effects are on, and the lighting policy. */
    effectsLight: capabilities.has("lighting.extension") && capabilities.has("lighting.rules.connection"),
    policyLight: capabilities.has("lighting.output"),
    /** A split board has a battery on each half. */
    split: capabilities.has("split"),
    /** The layer's stored lights, firmware defaults included. */
    preview,
    /** The light the tab edits for a key: its stored one. */
    lightOf: storedOf,
    /** A battery bar's keys, empty to full. */
    fillOrder,
    /** Gives keys a light on the layer shown, one change judged and undone as one. */
    set(light: KeyLight, leds: readonly number[]): Promise<IoWriteResult> {
      return io.apply("set_key_light", { layer, leds: light.kind === "bar" ? fillOrder(leds) : leds, light });
    },
    /** How many keys have a light of their own on the layer shown: a stored colour or a status light. */
    layerLights: new Set([...Object.keys(draft).map(Number), ...statusLightLeds(rules, layer)]).size,
    /** Removes them all, so the firmware's lights and the layers below show: one change, one Undo step. */
    clearLayer() {
      return io.apply("clear_layer_lights", { layer });
    },
    /** Paint: a key under the brush gets its light. A stroke is one step, and in
     *  Live it is written once the painting pauses (a scene is written whole). */
    paint(light: KeyLight, led: number) {
      const plan = planLight(light, [led], layer, rules, (each) => nodes[each] ?? 0);
      void io.paintLights(layer, plan.paint, plan.erase);
      if (plan.rules) void io.setRules(plan.rules);
    },
    colors,
    /** Your colors the presets do not already offer. */
    ownColors: () => palette.used(LED_PRESET_HEX),
    /** The color field's props for a light color: hex strings in the field, RGB here. */
    field(value: LightingRgb8 | null, onPick: (color: LightingRgb8 | null) => void) {
      return {
        value: value && rgbToHex(value),
        presets: LED_PRESET_HEX,
        palette: colors,
        onPick: (hex: string | null) => onPick(hex === null ? null : hexToRgb(hex)),
      };
    },
  };
}

export type KeyLights = ReturnType<typeof useKeyLights>;
