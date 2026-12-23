import type { LightingEffect, LightingOverlayCell, LightingSceneCell } from "../wire";
import type { LightingTarget } from "../view-types";

/** The keyboard as it is now: its active layers over the default one. */
export const LIVE_VIEW: LightingTarget = "overlay";

/** Black, the only way to hide a compiled cell: dropping the runtime cell that
 *  covers it would reveal the firmware default instead of turning the key off. */
export const BLACK_EFFECT: LightingEffect = { Solid: { color: { r: 0, g: 0, b: 0 } } };

/** Effects shown by the lighting editor for one isolated edit target.
 * Overlay never includes layer scenes; numeric targets show that layer's
 * compiled defaults underneath its editable runtime draft. */
export function targetPreviewEffects(
  target: LightingTarget,
  draft: Record<number, LightingOverlayCell>,
  compiledScenes: LightingSceneCell[],
): Map<number, LightingEffect> {
  const visible = new Map<number, LightingEffect>();
  if (target !== "overlay") {
    for (const cell of compiledScenes) {
      if (cell.layer === target) visible.set(cell.led_id, cell.effect);
    }
  }
  for (const cell of Object.values(draft)) visible.set(cell.led_id, cell.effect);
  return visible;
}

/** The scene table with one layer's cells replaced by `draft`. Every other
 *  layer passes through untouched — an applied layer is a whole-table write. */
export function sceneTableWithLayer(
  scenes: LightingSceneCell[],
  layer: number,
  draft: Record<number, LightingOverlayCell>,
): LightingSceneCell[] {
  return [
    ...scenes.filter((cell) => cell.layer !== layer),
    ...Object.values(draft).map(
      (cell): LightingSceneCell => ({ layer, led_id: cell.led_id, effect: cell.effect }),
    ),
  ];
}

/** Which layers a preview should treat as on: the board's live stack for the
 *  overlay, or the edited layer over the default layer for a layer target. */
export function previewActiveLayers(
  target: LightingTarget,
  activeLayers: number[],
  defaultLayer: number,
): Set<number> {
  return target === "overlay" ? new Set(activeLayers) : new Set([defaultLayer, target]);
}
