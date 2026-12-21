// A layer's lights as you want them (`want.scenes`) and as the keyboard holds
// them (`base.scenes`), each as an overlay-shaped record, and the edit that
// sets one layer's (ADR 0058).

import type { LightingOverlayCell, LightingSceneCell } from "../model/wire";
import type { WorkbenchState } from "../model/workbench-state";
import { sceneTableWithLayer } from "../model/lighting/preview";
import type { SyncItem } from "../sync";

/** The effects whose parameters are in play, base first and deduplicated —
 *  both slots may point at the same effect, which has one parameter set. */
export function paramEffects(base: number, overlay: number | undefined): number[] {
  return overlay === undefined || overlay === base ? [base] : [base, overlay];
}

export function cellsToRecord(cells: LightingOverlayCell[]): Record<number, LightingOverlayCell> {
  const out: Record<number, LightingOverlayCell> = {};
  for (const cell of cells) out[cell.led_id] = cell;
  return out;
}

/** One layer's stored scene cells, as an overlay-shaped draft (scenes have no
 *  TTL, so the ttl_ms slot is always empty). This is a layer draft's baseline. */
export function layerSceneCells(
  scenes: LightingSceneCell[],
  layer: number,
): Record<number, LightingOverlayCell> {
  const out: Record<number, LightingOverlayCell> = {};
  for (const cell of scenes) {
    if (cell.layer === layer)
      out[cell.led_id] = { led_id: cell.led_id, effect: cell.effect, ttl_ms: undefined };
  }
  return out;
}

/** A layer's lights as you want them, as an overlay-shaped draft. */
export function lightingDraftFor(state: Pick<WorkbenchState, "want">, layer: number): Record<number, LightingOverlayCell> {
  return layerSceneCells(state.want.scenes, layer);
}

/** The edit that sets a layer's lights to `draft`: the layer's item (sync/kinds/layer-lights.ts) and its cells. */
export function layerLightsEdit(layer: number, draft: Record<number, LightingOverlayCell>): { item: SyncItem; value: LightingSceneCell[] } {
  return { item: { kind: "lighting", layer }, value: sceneTableWithLayer([], layer, draft) };
}

/** The edit that paints `paint` on a layer and erases `erase` from it, on top of what you want. */
export function paintEdit(
  state: Pick<WorkbenchState, "want">,
  layer: number,
  paint: readonly LightingOverlayCell[],
  erase: readonly number[],
): { item: SyncItem; value: LightingSceneCell[] } {
  const draft = { ...lightingDraftFor(state, layer) };
  for (const cell of paint) draft[cell.led_id] = cell;
  for (const id of erase) delete draft[id];
  return layerLightsEdit(layer, draft);
}

/** What a layer's draft is staged against: its stored scene cells. */
export function lightingBaseFor(state: WorkbenchState, layer: number): Record<number, LightingOverlayCell> {
  return layerSceneCells(state.base.scenes, layer);
}
