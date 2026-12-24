// Guard's view of an image (ADR 0019): the layout `judgeChange` takes, read
// from a `KeyboardImage`, so any operation's result is judged like a key. Pure.

import { layerRef, slotRef, type GuardInput } from "../domain";
import type { BehaviorLabels } from "../model/behavior-labels";
import { decodeMacros, macroActions } from "../model/macros";
import { layersInUse } from "../model/layer-metadata";
import type { KeyboardImage } from "../sync/image";

/** Every name the layout gives: layers and profiles (the keyboard's own), and
 *  the labels of the other behaviors and combos, when they are known. */
function namesOf(image: KeyboardImage, labels: BehaviorLabels | undefined): NonNullable<GuardInput["names"]> {
  const layers = image.metadata.flatMap(({ occupied, name }, index) => (occupied ? [{ ref: layerRef(index), name }] : []));
  const profiles = (image.morseProfiles ?? []).flatMap((entry) => (entry ? [{ ref: slotRef("profile", entry.index), name: entry.name }] : []));
  const labelled = ([["macros", "macro"], ["morse", "morse"], ["forks", "fork"], ["combos", "combo"]] as const).flatMap(([kind, ref]) =>
    Object.entries(labels?.[kind] ?? {}).map(([slot, { name }]) => ({ ref: slotRef(ref, Number(slot)), name })),
  );
  return [...layers, ...profiles, ...labelled];
}

export function guardInputOf(image: KeyboardImage, cols: number, labels?: BehaviorLabels): GuardInput {
  const macros = decodeMacros(image.macroOps ?? []);
  return {
    defaultLayer: image.defaultLayer,
    metadata: image.metadata,
    names: namesOf(image, labels),
    source: {
      layers: image.layers,
      layersInUse: layersInUse(image.layers, image.metadata),
      cols,
      combos: image.combos,
      morse: image.morse,
      forks: image.forks,
      macroCount: macros.length,
      macroActions: macros.map(macroActions),
      macroOps: image.macroOps ?? [],
      encoders: image.encoders,
      profileSlots: (image.morseProfiles ?? []).flatMap((entry) => (entry ? [entry.index] : [])),
      profileCount: image.morseProfiles?.length,
    },
  };
}
