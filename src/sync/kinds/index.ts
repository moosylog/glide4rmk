// The kinds of stored item, each defined once (types.ts, ADR 0076). The list's
// order is the order a send writes them in, within their phase. Items not yet
// moved here are still named in sync/ and the draft (todo 71).

import type { LayerMapping } from "../../model/layer-mapping";
import { sameValue } from "../../model/deep-equal";
import type { KeyboardImage } from "../image";
import { autoMouseLayers } from "./auto-mouse-layers";
import { behavior } from "./behavior";
import { behaviorOptions } from "./behavior-options";
import { holdTriggerPositions } from "./hold-trigger-positions";
import { extension, extensionOverlay, layerPolicy, lightingState, program } from "./lighting-controls";
import { pointing } from "./pointing";
import { wakeLayers } from "./wake-layers";
import type { WholeItem } from "./types";

export type { ReviewArea, Stored, WholeItem, WritePhase } from "./types";

const RECORDS = [behaviorOptions, autoMouseLayers, pointing, wakeLayers, behavior, holdTriggerPositions, layerPolicy, lightingState, program, extension, extensionOverlay] as const;

/** The parts of the image stored as one item and defined by a record. */
export type WholeKind = (typeof RECORDS)[number]["kind"];

/** Those read only when asked for by their kind (`read.asked`). */
export type AskedKind = Extract<(typeof RECORDS)[number], { read: { asked: true } }>["kind"];

/** Every record, in write order within its phase. */
export const WHOLE_ITEMS: readonly WholeItem<WholeKind>[] = RECORDS;

/** Every part read only when asked for, asked for: a read of all the keyboard holds. */
export const EVERY_ASKED = Object.fromEntries(
  WHOLE_ITEMS.flatMap(({ kind, read }) => (read.asked === true ? [[kind, true]] : [])),
) as Record<AskedKind, true>;

/** What opening a keyboard asks for: every part read only when asked for, but
 *  those the keyboard's reports give it (`read.fromReports`). */
export const ASKED_AT_CONNECT = Object.fromEntries(
  WHOLE_ITEMS.flatMap(({ kind, read }) => (read.asked === true ? [[kind, !read.fromReports]] : [])),
) as Record<AskedKind, boolean>;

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
    if (value === undefined) continue;
    out[item.kind] = value !== null && item.remapLayers ? item.remapLayers(value as never, mapping) : value;
  }
  return out as Pick<KeyboardImage, WholeKind>;
}

/** Whether two values of a record's part are the same item (its own comparison, or the same value). */
export function sameItem(kind: WholeKind, a: unknown, b: unknown): boolean {
  const { same } = recordOf(kind);
  return same ? same(a as never, b as never) : sameValue(a, b);
}

/** Whether an item is compared, and so written: you want a value for it (not
 *  null), and the keyboard's side was read (not absent). A part a keyboard may
 *  lack is absent from the image when it was not read (ADR 0018). */
export function bothHold(from: KeyboardImage, to: KeyboardImage, kind: WholeKind): boolean {
  return from[kind] !== undefined && to[kind] !== undefined && (to[kind] !== null || recordOf(kind).nullIsValue === true);
}
