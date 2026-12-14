// The parts stored whole, each defined once (types.ts, ADR 0076). The list's
// order is the order a send writes them in, within their phase. The items
// named by index have records of their own shape (indexed.ts, ADR 0077);
// records.ts lists both.

import type { LayerMapping } from "../../model/layer-mapping";
import { sameValue } from "../../model/deep-equal";
import type { KeyboardImage } from "../image";
import { autoMouseLayers } from "./auto-mouse-layers";
import { behavior } from "./behavior";
import { behaviorOptions } from "./behavior-options";
import { holdTriggerPositions } from "./hold-trigger-positions";
import { extension, extensionOverlay, layerPolicy, lightingState, program } from "./lighting-controls";
import { macros } from "./macros";
import { pointing } from "./pointing";
import { rules } from "./rules";
import { wakeLayers } from "./wake-layers";
import type { WholeBody } from "./types";

export type { FileLimits, ReadCaps, ReviewArea, Stored, WholeItem, WritePhase } from "./types";
/** The rule table's record: the kept draft of an older build names its rules apart. */
export { rules } from "./rules";

const RECORDS = [
  macros,
  behaviorOptions,
  autoMouseLayers,
  pointing,
  wakeLayers,
  rules,
  behavior,
  holdTriggerPositions,
  layerPolicy,
  lightingState,
  program,
  extension,
  extensionOverlay,
] as const;

type Recorded = (typeof RECORDS)[number];

/** The kinds of the items a record defines. */
export type WholeKind = Recorded["kind"];

/** The part of the image an item of `I` is. */
export type PartOf<I extends WholeKind> = Extract<Recorded, { kind: I }> extends infer R
  ? R extends { part: infer P extends keyof KeyboardImage } ? P : I & keyof KeyboardImage
  : never;

/** The parts of the image the records define. */
export type WholePart = PartOf<WholeKind>;

/** Those read only when asked for by their kind (`read.asked`). */
export type AskedKind = Extract<Recorded, { read: { asked: true } }>["kind"];

/** A record, with its part and kind as the list's unions. */
export type AnyWhole = WholeBody<WholePart> & { kind: WholeKind; part?: WholePart };

/** Every record, in write order within its phase. */
export const WHOLE_ITEMS: readonly AnyWhole[] = RECORDS;

/** Every part read only when asked for, asked for: a read of all the keyboard holds. */
export const EVERY_ASKED = Object.fromEntries(
  WHOLE_ITEMS.flatMap(({ kind, read }) => (read.asked === true ? [[kind, true]] : [])),
) as Record<AskedKind, true>;

/** What opening a keyboard asks for: every part read only when asked for, but
 *  those the keyboard's reports give it (`read.fromReports`). */
export const ASKED_AT_CONNECT = Object.fromEntries(
  WHOLE_ITEMS.flatMap(({ kind, read }) => (read.asked === true ? [[kind, !read.fromReports]] : [])),
) as Record<AskedKind, boolean>;

const BY_KIND = new Map<string, AnyWhole>(WHOLE_ITEMS.map((item) => [item.kind, item]));

/** The record of a kind of item, when it has one. */
export function wholeItemOf(kind: string): AnyWhole | undefined {
  return BY_KIND.get(kind);
}

/** The record of a kind that has one. */
export function recordOf(kind: WholeKind): AnyWhole {
  return BY_KIND.get(kind)!; // BY_KIND holds every WHOLE_ITEMS entry
}

/** The part of the image a record's item is. */
export function partOf(record: Pick<AnyWhole, "kind" | "part">): WholePart {
  return record.part ?? (record.kind as WholePart);
}

/** Whether an item (or a step) is of a kind a record defines. */
export function isWhole<T extends { kind: string }>(item: T): item is Extract<T, { kind: WholeKind }> {
  return BY_KIND.has(item.kind);
}

/** Only the parts of an image a record defines, each with every layer it names moved. */
export function remapWholeItems(image: Pick<KeyboardImage, WholePart>, mapping: LayerMapping): Pick<KeyboardImage, WholePart> {
  const out: Partial<Record<WholePart, unknown>> = {};
  for (const item of WHOLE_ITEMS) {
    const part = partOf(item);
    const value = image[part];
    if (value === undefined) continue;
    out[part] = value !== null && item.remapLayers ? item.remapLayers(value as never, mapping) : value;
  }
  return out as Pick<KeyboardImage, WholePart>;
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
  const record = recordOf(kind);
  const part = partOf(record);
  return from[part] !== undefined && to[part] !== undefined && (to[part] !== null || record.nullIsValue === true);
}

/** When a send writes an item of a record, for this change. */
export function phaseOf(kind: WholeKind, from: unknown, to: unknown): AnyWhole["phase"] {
  const record = recordOf(kind);
  return record.phaseOf ? record.phaseOf(from as never, to as never) : record.phase;
}
