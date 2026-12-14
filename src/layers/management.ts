import type {
  ComboDefinition,
  EncoderAction,
  Fork,
  KeyAction,
  LightingConditionalSceneCell,
  LightingSceneCell,
  Morse,
} from "../model/wire";
import type { LayerMetadata } from "../session/types";
import type { KeyboardImage } from "../sync/image";
import { layerName } from "../model/layer-names";
import { mapLayer, type LayerMapping } from "../model/layer-mapping";
import type { WholePart } from "../sync/kinds";
import { relayered } from "../sync/kinds/records";

export { remapKeyAction } from "../sync/kinds/layer-remap";

export interface LayerRewriteSnapshot extends Pick<KeyboardImage, WholePart> {
  metadata: LayerMetadata[];
  layers: KeyAction[][];
  encoders: EncoderAction[][];
  defaultLayer: number;
  activeLayers: number[];
  combos: ComboDefinition[];
  morse: Morse[];
  forks: Fork[];
  scenes: LightingSceneCell[];
  compiledScenes: LightingSceneCell[];
  compiledConditionalScenes: LightingConditionalSceneCell[];
}

export interface LayerRewrite extends LayerRewriteSnapshot {
  /** Destination slot -> source slot. Omitted slots are physically cleared. */
  order: number[];
}

export type LayerStructureOperation =
  | { type: "move"; layer: number; to: number }
  | { type: "delete"; layer: number };

function occupiedPrefix(metadata: LayerMetadata[]): number {
  const count = metadata.findIndex((slot) => !slot.occupied);
  const occupied = count < 0 ? metadata.length : count;
  if (metadata.slice(occupied).some((slot) => slot.occupied)) {
    throw new Error("layer metadata is sparse; compact it before editing layer structure");
  }
  return occupied;
}

function assertImmutableLayerRefsStayPut(
  snapshot: LayerRewriteSnapshot,
  mapping: LayerMapping,
): void {
  const named = (layer: number) => layerName(snapshot.metadata, layer);
  for (const cell of snapshot.compiledScenes) {
    if (mapLayer(cell.layer, mapping, "compiled lighting scene") !== cell.layer) {
      throw new Error(
        `${named(cell.layer)} is fixed by a compiled lighting scene; this firmware cannot move it losslessly`,
      );
    }
  }
  for (const cell of snapshot.compiledConditionalScenes) {
    const condition = cell.conditions.layer;
    if (
      condition !== undefined &&
      mapLayer(condition.layer, mapping, "compiled lighting condition") !== condition.layer
    ) {
      throw new Error(
        `${named(condition.layer)} is fixed by a compiled lighting condition; this firmware cannot move it losslessly`,
      );
    }
  }
}

/**
 * Plan a lossless fixed-capacity delete or reorder. This is deliberately pure:
 * callers must finish this preflight before issuing the first device write.
 */
export function planLayerRewrite(
  snapshot: LayerRewriteSnapshot,
  operation: LayerStructureOperation,
): LayerRewrite {
  const occupied = occupiedPrefix(snapshot.metadata);
  if (occupied < 1) throw new Error("the keyboard must retain a base layer");
  if (operation.layer < 0 || operation.layer >= occupied) {
    throw new Error(`${layerName(snapshot.metadata, operation.layer)} is not occupied`);
  }
  const activeNonDefault = snapshot.activeLayers.filter(
    (layer) => layer !== snapshot.defaultLayer,
  );
  if (activeNonDefault.length > 0) {
    throw new Error(`release active layer(s) ${activeNonDefault.join(", ")} before editing layers`);
  }

  const order = Array.from({ length: occupied }, (_, layer) => layer);
  if (operation.type === "delete") {
    if (occupied === 1) throw new Error("the base layer cannot be deleted");
    if (operation.layer === snapshot.defaultLayer) {
      throw new Error("make another layer the default before deleting this layer");
    }
    order.splice(operation.layer, 1);
  } else {
    if (operation.to < 0 || operation.to >= occupied) {
      throw new Error(`destination ${operation.to} is outside the occupied layer range`);
    }
    const [moved] = order.splice(operation.layer, 1);
    order.splice(operation.to, 0, moved);
  }

  const mapping = new Map(order.map((source, destination) => [source, destination]));
  assertImmutableLayerRefsStayPut(snapshot, mapping);

  const capacity = snapshot.metadata.length;
  if (snapshot.layers.length !== capacity || snapshot.encoders.length !== capacity) {
    throw new Error("layer transaction snapshot does not cover the full firmware capacity");
  }

  return {
    ...snapshot,
    order,
    activeLayers: snapshot.activeLayers.map((layer) =>
      mapLayer(layer, mapping, "active layer state"),
    ),
    // The keys, encoders and slots, the layer names, the default layer, the
    // layer lights and the parts stored whole, each as its record moves it
    // (sync/kinds).
    ...relayered(snapshot, { order, mapping }),
  };
}
