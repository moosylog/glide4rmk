// An encoder: what turning it each way does, per layer.

import { sameValue } from "../../model/deep-equal";
import type { EncoderAction } from "../../model/wire";
import { replaced, type ItemRecord } from "./indexed";
import { remapEncoder } from "./layer-remap";
import { ENCODER_ACTION } from "../../model/item-schemas";

export type EncoderItem = { kind: "encoder"; layer: number; id: number };
export type EncoderStep = { kind: "encoder"; layer: number; id: number; action: EncoderAction };

const noEncoder = (): EncoderAction => ({ clockwise: "No", counter_clockwise: "No" });

export const encoder = {
  kind: "encoder",
  description: "Each encoder on each layer: what turning it clockwise and counter-clockwise does.",
  schema: () => ENCODER_ACTION,
  key: ({ layer, id }) => `encoder:${layer}:${id}`,
  list: (_from, to) => to.encoders.flatMap((row, layer) => row.map((_, id) => ({ kind: "encoder" as const, layer, id }))),
  valueAt: (image, { layer, id }) => image.encoders[layer]?.[id],
  withValue: (image, { layer, id }, value) => ({
    ...image,
    encoders: replaced(image.encoders, layer, replaced(image.encoders[layer] ?? [], id, value as EncoderAction)),
  }),
  plan: (from, to) =>
    to.encoders.flatMap((row, layer) =>
      row.flatMap((action, id) => (sameValue(from.encoders[layer]?.[id], action) ? [] : [{ phase: "change" as const, step: { kind: "encoder" as const, layer, id, action } }])),
    ),
  steps: ["encoder"],
  write: (session, { layer, id, action }) => session.keymap.setEncoder(id, layer, action),
  // An encoder is mapped by what it holds; those of a layer that moves go with it.
  remapValue: (value, mapping) => remapEncoder(value as EncoderAction, mapping, "encoder"),
  relayer: (image, { order, mapping }) => {
    const count = image.encoders[0]?.length ?? 0;
    return {
      encoders: image.encoders.map((_, destination) => {
        const source = order[destination];
        if (source === undefined) return Array.from({ length: count }, noEncoder);
        return image.encoders[source].map((action, index) => remapEncoder(action, mapping, `layer ${source} encoder ${index}`));
      }),
    };
  },
  review: ({ layer }) => ({ area: "encoders", layer }),
} satisfies ItemRecord<EncoderItem, EncoderStep>;
