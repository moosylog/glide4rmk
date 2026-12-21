// A layer's lights: its cells of the scene table, one item per layer. The
// keyboard takes the scene table whole, so a change to any layer's lights is
// written as the table (`replaceScenes`, which stores only the cells that
// differ and reports them one by one).

import { sameValue } from "../../model/deep-equal";
import { stagedBetween } from "../../model/lighting/compare";
import type { LightingOverlayCell } from "../../model/lighting-types";
import { layerName } from "../../model/layer-names";
import type { LightingSceneCell } from "../../model/wire";
import { plural, type ItemRecord } from "./indexed";
import { SCENE_CELL } from "../../model/item-schemas";
import { about, list } from "../../model/schema";

export type LayerLightsItem = { kind: "lighting"; layer: number };
export type LayerLightsStep = { kind: "scenes"; value: LightingSceneCell[] };

/** One layer's cells, in LED order (the keyboard keeps its own order, which means nothing). */
function layerCells(scenes: readonly LightingSceneCell[], layer: number): LightingSceneCell[] {
  return scenes.filter((cell) => cell.layer === layer).sort((a, b) => a.led_id - b.led_id);
}

/** A scene table in one order. The keyboard holds one cell per layer and LED and
 *  keeps them grouped by layer in its own order, so the order means nothing:
 *  two tables are the same when they hold the same cells. (Rules are different:
 *  their order is the order they are tried in.) */
function sceneOrder(scenes: readonly LightingSceneCell[]): LightingSceneCell[] {
  return [...scenes].sort((a, b) => a.layer - b.layer || a.led_id - b.led_id);
}

/** One layer's cells by LED, as the lighting compare takes them. */
function byLed(cells: unknown, layer: number): Record<number, LightingOverlayCell> {
  const out: Record<number, LightingOverlayCell> = {};
  for (const cell of (cells as LightingSceneCell[] | undefined) ?? []) {
    if (cell.layer === layer) out[cell.led_id] = { led_id: cell.led_id, effect: cell.effect, ttl_ms: undefined };
  }
  return out;
}

export const layerLights = {
  kind: "lighting",
  description: "Each layer's lights: the colour or effect of each LED while the layer is on.",
  schema: () => about(list(SCENE_CELL), "The keys' lights while the layer is on."),
  capability: "lighting.scenes",
  key: ({ layer }) => `lighting:${layer}`,
  // The layers that hold cells in either image.
  list: (from, to) =>
    [...new Set([...from.scenes, ...to.scenes].map((cell) => cell.layer))].sort((x, y) => x - y).map((layer) => ({ kind: "lighting", layer })),
  valueAt: (image, { layer }) => layerCells(image.scenes, layer),
  withValue: (image, { layer }, value) => ({
    ...image,
    scenes: [...image.scenes.filter((cell) => cell.layer !== layer), ...((value as LightingSceneCell[] | undefined) ?? [])],
  }),
  plan: (from, to) => (sameValue(sceneOrder(from.scenes), sceneOrder(to.scenes)) ? [] : [{ phase: "change", step: { kind: "scenes", value: to.scenes } }]),
  steps: ["scenes"],
  write: async (session, { value }, onCells) => {
    await session.lighting.scenes.replaceScenes(value, onCells);
  },
  cells: ({ value }) => value.length,
  words: ({ value }) => `The layer lights (${value.length} cells)`,
  // A layer's lights move with it. Every other surface refuses rather than
  // dropping; painted cells are no different, and losing them is not part of
  // deleting a layer.
  relayer: (image, { mapping }) => ({
    scenes: image.scenes.map((cell) => {
      const layer = mapping.get(cell.layer);
      if (layer === undefined) throw new Error(`${layerName(image.metadata, cell.layer)} still has painted lighting; clear it first`);
      return { ...structuredClone(cell), layer };
    }),
  }),
  review: ({ layer }) => ({ area: "lighting", layer }),
  count: ({ layer }, before, after) => stagedBetween(byLed(after, layer), byLed(before, layer)).size,
  file: {
    section: "lighting",
    keys: ["scenes"],
    at: 4,
    name: "the layer lights",
    order: sceneOrder,
    out: (image) => ({ scenes: image.scenes }),
    into: (image, { scenes: value }) => {
      const scenes = value as LightingSceneCell[] | undefined;
      return scenes === undefined || sameValue(sceneOrder(scenes), sceneOrder(image.scenes))
        ? { image }
        : { image: { ...image, scenes }, applied: [plural(scenes.length, "scene cell")] };
    },
  },
} satisfies ItemRecord<LayerLightsItem, LayerLightsStep>;
