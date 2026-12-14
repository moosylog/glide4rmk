// How a layer move rewrites each part that names a layer, one value at a
// time: a key's action, an encoder, a combo, a tap pattern, a fork. The
// records of keys, encoders and slots apply them to the whole keyboard
// (`relayer`) and to one drafted item (`remapValue`, workbench/draft/layer-change.ts).

import type { Action, ComboDefinition, EncoderAction, Fork, KeyAction, Morse } from "../../model/wire";
import { mapActionLayers, mapKeyActionLayers } from "../../domain";
import { EVERY_LAYER } from "../../model/combos";
import { mapLayer, remapMask, type LayerMapping } from "../../model/layer-mapping";

function remapAction(action: Action, mapping: LayerMapping, path: string): Action {
  // The domain knows which actions carry a layer; this only says what to do with it.
  return structuredClone(mapActionLayers(action, (layer) => mapLayer(layer, mapping, path)));
}

export function remapKeyAction(
  action: KeyAction,
  mapping: LayerMapping,
  path: string,
): KeyAction {
  return structuredClone(
    mapKeyActionLayers(action, (layer, part) => mapLayer(layer, mapping, part ? `${path} ${part}` : path)),
  );
}

export function remapEncoder(encoder: EncoderAction, mapping: LayerMapping, path: string): EncoderAction {
  return {
    clockwise: remapKeyAction(encoder.clockwise, mapping, path),
    counter_clockwise: remapKeyAction(encoder.counter_clockwise, mapping, path),
  };
}

export function remapCombo(
  definition: ComboDefinition,
  mapping: LayerMapping,
  index: number,
): ComboDefinition {
  if ("Actions" in definition) {
    const combo = definition.Actions;
    return {
      Actions: {
        ...combo,
        actions: combo.actions.map((action, actionIndex) =>
          remapKeyAction(action, mapping, `combo ${index} trigger ${actionIndex}`),
        ),
        output: remapKeyAction(combo.output, mapping, `combo ${index} output`),
        layers: remapComboLayers(combo.layers, mapping, index),
      },
    };
  }
  const combo = definition.Positions;
  return {
    Positions: {
      ...combo,
      positions: structuredClone(combo.positions),
      output: remapKeyAction(combo.output, mapping, `combo ${index} output`),
      layers: remapComboLayers(combo.layers, mapping, index),
    },
  };
}

/** A combo's layer mask after the move; every layer it names must survive. */
function remapComboLayers(mask: number, mapping: LayerMapping, index: number): number {
  if (mask >>> 0 === EVERY_LAYER) return EVERY_LAYER;
  let remapped = 0;
  for (let layer = 0; layer < 32; layer += 1) {
    if (((mask >>> layer) & 1) === 0) continue;
    remapped |= 1 << mapLayer(layer, mapping, `combo ${index}`);
  }
  return remapped >>> 0;
}

export function remapMorse(morse: Morse, mapping: LayerMapping, index: number): Morse {
  return {
    ...structuredClone(morse),
    actions: morse.actions.map(([pattern, action]) => [pattern, remapAction(action, mapping, `morse ${index}`)]),
  };
}

export function remapFork(fork: Fork, mapping: LayerMapping, index: number): Fork {
  return {
    ...structuredClone(fork),
    layers: fork.layers === 0xffffffff ? fork.layers : remapMask(fork.layers, mapping),
    trigger: remapKeyAction(fork.trigger, mapping, `fork ${index} trigger`),
    negative_output: remapKeyAction(fork.negative_output, mapping, `fork ${index} negative`),
    positive_output: remapKeyAction(fork.positive_output, mapping, `fork ${index} positive`),
  };
}
