// The default layer: the layer the keyboard starts on. One item.

import { mapLayer } from "../../model/layer-mapping";
import type { ItemRecord } from "./indexed";
import { about, integer } from "../../model/schema";

export type DefaultLayerItem = { kind: "defaultLayer" };
export type DefaultLayerStep = { kind: "defaultLayer"; layer: number };

export const defaultLayer = {
  kind: "defaultLayer",
  description: "The layer the keyboard starts on.",
  schema: () => about(integer(0), "The layer the keyboard starts on, by its slot."),
  key: () => "defaultLayer",
  list: () => [{ kind: "defaultLayer" }],
  valueAt: (image) => image.defaultLayer,
  withValue: (image, _item, value) => ({ ...image, defaultLayer: value as number }),
  plan: (from, to) => (from.defaultLayer === to.defaultLayer ? [] : [{ phase: "change", step: { kind: "defaultLayer", layer: to.defaultLayer } }]),
  steps: ["defaultLayer"],
  write: (session, { layer }) => session.keymap.setDefaultLayer(layer),
  remapValue: (value, mapping) => mapLayer(value as number, mapping, "default layer"),
  relayer: (image, { mapping }) => ({ defaultLayer: mapLayer(image.defaultLayer, mapping, "default layer") }),
  review: () => ({ area: "layers" }),
  file: {
    section: "top",
    keys: ["default_layer"],
    at: 2,
    name: "the default layer",
    out: (image) => ({ default_layer: image.defaultLayer }),
    into: (image, { default_layer: value }) => ({ image: value === undefined ? image : { ...image, defaultLayer: value as number } }),
  },
} satisfies ItemRecord<DefaultLayerItem, DefaultLayerStep>;
