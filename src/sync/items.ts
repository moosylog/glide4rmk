// The items a keyboard stores, named one by one (ADR 0018): a key, an encoder,
// a combo, morse or fork slot, a layer's name, a layer's lighting, the rule
// table, a morse profile, an effect's parameter, the effect program, each
// keyboard-wide setting and the live lighting controls. The planner writes in steps (a run of
// keys, a whole scene table); the draft, the three-way check, the history and
// the kept draft speak of items: what differs between two images, the value an
// item has in one, and an image with some items set. Pure.

import { sameValue } from "../model/deep-equal";
import type { KeyboardImage, SlotTable } from "./image";
import { ITEM_RECORDS, itemRecordOf, type IndexedItem } from "./kinds/records";
import type { WholeKind } from "./kinds";

/** One stored item, named the same way everywhere. */
export type SyncItem =
  | { kind: "key"; layer: number; offset: number }
  | { kind: "encoder"; layer: number; id: number }
  | { kind: "slot"; table: SlotTable; index: number }
  /** An item named by index, defined by its record (sync/kinds). */
  | IndexedItem
  /** A part stored whole, defined by its record (sync/kinds). */
  | { kind: WholeKind }
  | { kind: "morseProfile"; index: number }
  | { kind: "effectParam"; effect: number; index: number };

export type ItemKind = SyncItem["kind"];

/** An item that differs between two images, with its value in each. */
export interface ItemChange {
  item: SyncItem;
  from: unknown;
  to: unknown;
}

/** An item's name as a map key: `key:0:12`, `rules`. */
export function itemKey(item: SyncItem): string {
  const record = itemRecordOf(item.kind);
  if (record) return record.key(item);
  switch (item.kind) {
    case "key":
      return `key:${item.layer}:${item.offset}`;
    case "encoder":
      return `encoder:${item.layer}:${item.id}`;
    case "slot":
      return `slot:${item.table}:${item.index}`;
    case "morseProfile":
      return `morseProfile:${item.index}`;
    case "effectParam":
      return `effectParam:${item.effect}:${item.index}`;
    default:
      return item.kind;
  }
}

/** The value an item has in an image; undefined when the image does not hold it. */
export function valueAt(image: KeyboardImage, item: SyncItem): unknown {
  const record = itemRecordOf(item.kind);
  if (record) return record.valueAt(image, item);
  switch (item.kind) {
    case "key":
      return image.layers[item.layer]?.[item.offset];
    case "encoder":
      return image.encoders[item.layer]?.[item.id];
    case "slot":
      return image[item.table][item.index];
    case "morseProfile":
      return image.morseProfiles?.[item.index];
    case "effectParam":
      return image.effectParams?.[item.effect]?.[item.index];
  }
}

const replaced = <T,>(list: readonly T[], index: number, value: T): T[] => {
  const next = [...list];
  next[index] = value;
  return next;
};

function withValue(image: KeyboardImage, item: SyncItem, value: unknown): KeyboardImage {
  const record = itemRecordOf(item.kind);
  if (record) return record.withValue(image, item, value);
  switch (item.kind) {
    case "key":
      return { ...image, layers: replaced(image.layers, item.layer, replaced(image.layers[item.layer] ?? [], item.offset, value as never)) };
    case "encoder":
      return { ...image, encoders: replaced(image.encoders, item.layer, replaced(image.encoders[item.layer] ?? [], item.id, value as never)) };
    case "slot":
      return { ...image, [item.table]: replaced(image[item.table] as unknown[], item.index, value) };
    case "morseProfile":
      return { ...image, morseProfiles: replaced(image.morseProfiles ?? [], item.index, value as never) };
    case "effectParam": {
      const params = image.effectParams ?? {};
      return { ...image, effectParams: { ...params, [item.effect]: replaced(params[item.effect] ?? [], item.index, value as number) } };
    }
    default:
      return image;
  }
}

/** The image with each item set to its value. */
export function withValues(image: KeyboardImage, values: Iterable<{ item: SyncItem; value: unknown }>): KeyboardImage {
  let next = image;
  for (const { item, value } of values) next = withValue(next, item, value);
  return next;
}

/** Every item that differs between `from` and `to`, in a stable order. A part
 *  `to` does not hold (no macros read, no behaviour options, no pointing) is
 *  not compared, as the planner does not write it (ADR 0012). */
export function differences(from: KeyboardImage, to: KeyboardImage): ItemChange[] {
  const out: ItemChange[] = [];
  const check = (item: SyncItem, a: unknown, b: unknown, same = sameValue) => {
    if (!same(a, b)) out.push({ item, from: a, to: b });
  };
  to.layers.forEach((cells, layer) =>
    cells.forEach((action, offset) => check({ kind: "key", layer, offset }, from.layers[layer]?.[offset], action)),
  );
  to.encoders.forEach((row, layer) =>
    row.forEach((action, id) => check({ kind: "encoder", layer, id }, from.encoders[layer]?.[id], action)),
  );
  for (const table of ["combos", "morse", "forks"] as const) {
    to[table].forEach((value, index) => check({ kind: "slot", table, index }, from[table][index], value));
  }
  for (const record of ITEM_RECORDS) {
    for (const item of record.list(from, to)) {
      check(item as SyncItem, record.valueAt(from, item), record.valueAt(to, item), record.same ?? sameValue);
    }
  }
  // The parts a keyboard may lack: compared only when both images hold them.
  const both = <K extends keyof KeyboardImage>(part: K) => from[part] !== undefined && to[part] !== undefined;
  if (both("morseProfiles")) {
    to.morseProfiles!.forEach((entry, index) => check({ kind: "morseProfile", index }, from.morseProfiles![index] ?? null, entry ?? null));
  }
  for (const [key, values] of Object.entries(to.effectParams ?? {})) {
    const effect = Number(key);
    const before = from.effectParams?.[effect];
    if (before) values.forEach((value, index) => check({ kind: "effectParam", effect, index }, before[index], value));
  }
  return out;
}
