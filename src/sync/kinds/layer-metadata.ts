// A layer slot's metadata: whether it is used, and its name. One item per slot.

import { sameValue } from "../../model/deep-equal";
import type { LayerMetadata } from "../../session/types";
import { plural, replaced, type ItemRecord } from "./indexed";
import { about, exactly, flag, object, text } from "../../model/schema";

const LAYER_METADATA = about(
  exactly<LayerMetadata>()(object({ occupied: about(flag(), "Whether the layer is in use."), name: about(text(), "Its name, at most 32 UTF-8 bytes.") })),
  "A layer slot: in use or not, and its name.",
);

export type LayerMetadataItem = { kind: "layerMetadata"; layer: number };
export type LayerMetadataStep = { kind: "layerMetadata"; layer: number; value: LayerMetadata };

export const layerMetadata = {
  kind: "layerMetadata",
  description: "Each layer slot: whether it is used, and its name. Empty when the firmware keeps none.",
  schema: () => LAYER_METADATA,
  key: ({ layer }) => `layerMetadata:${layer}`,
  list: (_from, to) => to.metadata.map((_, layer) => ({ kind: "layerMetadata", layer })),
  valueAt: (image, { layer }) => image.metadata[layer],
  withValue: (image, { layer }, value) => ({ ...image, metadata: replaced(image.metadata, layer, value as LayerMetadata) }),
  // A slot taken into use is named before the keys that switch to it; one let go goes last.
  plan: (from, to) =>
    to.metadata.flatMap((value, layer) =>
      sameValue(from.metadata[layer], value) ? [] : [{ phase: value.occupied ? "create" : "remove", step: { kind: "layerMetadata", layer, value } }],
    ),
  steps: ["layerMetadata"],
  write: (session, { layer, value }) => session.keymap.setLayerMetadata(layer, value),
  words: ({ layer }) => `Layer ${layer + 1}'s name`,
  // The slots move with their layers; a slot no layer moves to is let go.
  relayer: (image, { order }) => ({
    metadata: image.metadata.map((_, destination) => {
      const source = order[destination];
      return source === undefined ? { occupied: false, name: "" } : structuredClone(image.metadata[source]);
    }),
  }),
  review: () => ({ area: "layers" }),
  file: {
    section: "top",
    keys: ["layer_names"],
    at: 1,
    name: "the layer names",
    // A keyboard without the metadata endpoints keeps none: the file then says nothing.
    out: (image) => ({ layer_names: image.metadata.length > 0 ? image.metadata : undefined }),
    // Occupies and labels the slots the file names; slots it does not list
    // keep their metadata, as their keys are left alone.
    into(image, section) {
      const value = section.layer_names as LayerMetadata[] | undefined;
      if (value === undefined) return { image };
      if (image.metadata.length === 0) return { image, skipped: ["layer names (this keyboard does not store layer metadata)"] };
      const metadata = [...image.metadata];
      let changed = 0;
      value.forEach((entry, layer) => {
        if (layer >= metadata.length || sameValue(metadata[layer], entry)) return;
        metadata[layer] = entry;
        changed += 1;
      });
      return changed === 0 ? { image } : { image: { ...image, metadata }, applied: [plural(changed, "layer name")] };
    },
  },
} satisfies ItemRecord<LayerMetadataItem, LayerMetadataStep>;
