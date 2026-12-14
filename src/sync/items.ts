// The items a keyboard stores, named one by one (ADR 0018): a key, an encoder,
// a combo, morse or fork slot, a layer's name, a layer's lighting, the rule
// table, a morse profile, an effect's parameter, the effect program, each
// keyboard-wide setting and the live lighting controls. The planner writes in steps (a run of
// keys, a whole scene table); the draft, the three-way check, the history and
// the kept draft speak of items: what differs between two images, the value an
// item has in one, and an image with some items set. Pure.

import { sameValue } from "../model/deep-equal";
import type { KeyboardImage } from "./image";
import { ITEM_RECORDS, itemRecordOf, type IndexedItem } from "./kinds/records";
import type { WholeKind } from "./kinds";

/** One stored item, named the same way everywhere. Every kind has a record (sync/kinds). */
export type SyncItem =
  /** An item named by index: a key, an encoder, a slot, a layer's name or lights, the default layer, a profile, an effect's parameter. */
  | IndexedItem
  /** A part stored whole. */
  | { kind: WholeKind };

export type ItemKind = SyncItem["kind"];

/** An item that differs between two images, with its value in each. */
export interface ItemChange {
  item: SyncItem;
  from: unknown;
  to: unknown;
}

/** An item's name as a map key: `key:0:12`, `rules`. A kind no record has
 *  (a kept draft of some other build) is named by its kind. */
export function itemKey(item: SyncItem): string {
  return itemRecordOf(item.kind)?.key(item) ?? item.kind;
}

/** The value an item has in an image; undefined when the image does not hold it. */
export function valueAt(image: KeyboardImage, item: SyncItem): unknown {
  const record = itemRecordOf(item.kind);
  return record ? record.valueAt(image, item) : (image as unknown as Record<string, unknown>)[item.kind];
}

/** The image with each item set to its value. */
export function withValues(image: KeyboardImage, values: Iterable<{ item: SyncItem; value: unknown }>): KeyboardImage {
  let next = image;
  for (const { item, value } of values) {
    const record = itemRecordOf(item.kind);
    next = record ? record.withValue(next, item, value) : ({ ...next, [item.kind]: value } as KeyboardImage);
  }
  return next;
}

/** Every item that differs between `from` and `to`, in a stable order. A part
 *  `to` does not hold (no macros read, no behaviour options, no pointing) is
 *  not compared, as the planner does not write it (ADR 0012). */
export function differences(from: KeyboardImage, to: KeyboardImage): ItemChange[] {
  const out: ItemChange[] = [];
  for (const record of ITEM_RECORDS) {
    const same = record.same ?? sameValue;
    for (const item of record.list(from, to)) {
      const [a, b] = [record.valueAt(from, item), record.valueAt(to, item)];
      if (!same(a, b)) out.push({ item: item as SyncItem, from: a, to: b });
    }
  }
  return out;
}
