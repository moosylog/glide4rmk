// The kinds of stored item, each defined once (types.ts, ADR 0076). The list's
// order is the order a send writes them in, within their phase. Items not yet
// moved here are still named in sync/ and the draft (todo 71).

import type { LayerMapping } from "../../model/layer-mapping";
import type { KeyboardImage } from "../image";
import { autoMouseLayers } from "./auto-mouse-layers";
import type { WholeItem } from "./types";

export type { ReviewArea, WholeItem, WritePhase } from "./types";

export const WHOLE_ITEMS = [autoMouseLayers] as const;

/** The parts of the image stored as one item and defined by a record. */
export type WholeKind = (typeof WHOLE_ITEMS)[number]["kind"];

const BY_KIND = new Map<string, WholeItem<WholeKind>>(WHOLE_ITEMS.map((item) => [item.kind, item]));

/** The record of a kind of item, when it has one. */
export function wholeItemOf(kind: string): WholeItem<WholeKind> | undefined {
  return BY_KIND.get(kind);
}

/** The record of a kind that has one. */
export function recordOf(kind: WholeKind): WholeItem<WholeKind> {
  return BY_KIND.get(kind)!; // BY_KIND holds every WHOLE_ITEMS entry
}

/** Whether an item (or a step) is of a kind a record defines. */
export function isWhole<T extends { kind: string }>(item: T): item is Extract<T, { kind: WholeKind }> {
  return BY_KIND.has(item.kind);
}

/** Only the parts of an image a record defines, each with every layer it names moved. */
export function remapWholeItems(image: Pick<KeyboardImage, WholeKind>, mapping: LayerMapping): Pick<KeyboardImage, WholeKind> {
  const out: Partial<Record<WholeKind, unknown>> = {};
  for (const item of WHOLE_ITEMS) {
    const value = image[item.kind];
    out[item.kind] = value !== undefined && value !== null && item.remapLayers ? item.remapLayers(value, mapping) : value;
  }
  return out as Pick<KeyboardImage, WholeKind>;
}

/** Whether two images both hold an item's part: a part either lacks is not compared or written. */
export function bothHold(from: KeyboardImage, to: KeyboardImage, kind: WholeKind): boolean {
  return from[kind] !== undefined && from[kind] !== null && to[kind] !== undefined && to[kind] !== null;
}
