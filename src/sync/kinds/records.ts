// Every kind of stored item that has a record, in the order a send writes them
// within their phase (ADR 0076, 0077): the keys, encoders, slots and the items
// tied to a layer, the parts stored whole (each as a record of one item), then
// the per-index tables. The item list, the planner, the writer, the layer
// rewrites, Review & send and the file code loop over this list: every kind
// of stored item has a record here.

import type { LayerMapping } from "../../model/layer-mapping";
import type { KeyboardImage } from "../image";
import { defaultLayer, type DefaultLayerItem, type DefaultLayerStep } from "./default-layer";
import { encoder, type EncoderItem, type EncoderStep } from "./encoder";
import { key, type KeyItem, type KeyStep } from "./key";
import { slot, type SlotItem, type SlotStep } from "./slot";
import { bothHold, partOf, phaseOf, remapWholeItems, sameItem, WHOLE_ITEMS, type AnyWhole, type PartOf, type WholeKind } from "./index";
import type { ItemRecord, LayerMove } from "./indexed";
import { layerLights, type LayerLightsItem, type LayerLightsStep } from "./layer-lights";
import { layerMetadata, type LayerMetadataItem, type LayerMetadataStep } from "./layer-metadata";
import { morseProfile, type MorseProfileItem, type MorseProfileStep } from "./morse-profile";
import { effectParam, type EffectParamItem, type EffectParamStep } from "./effect-param";
import type { Stored } from "./types";

/** Written before the parts stored whole: the keys, the encoders, the slots
 *  and the items tied to a layer. */
const BEFORE_WHOLE = [key, encoder, slot, layerMetadata, defaultLayer, layerLights] as const;
/** Written after them: the per-index tables a keyboard may lack. */
const AFTER_WHOLE = [morseProfile, effectParam] as const;
const INDEXED = [...BEFORE_WHOLE, ...AFTER_WHOLE] as const;

/** An item of a kind named by index, as its record names it. */
export type IndexedItem = KeyItem | EncoderItem | SlotItem | LayerMetadataItem | DefaultLayerItem | LayerLightsItem | MorseProfileItem | EffectParamItem;
/** A step a record of an indexed kind is written in. */
export type IndexedStep = KeyStep | EncoderStep | SlotStep | LayerMetadataStep | DefaultLayerStep | LayerLightsStep | MorseProfileStep | EffectParamStep;
/** The kinds named by index that have a record. */
export type IndexedKind = IndexedItem["kind"];

/** A part stored whole, written with its record's call. */
export type WholeStep = { [K in WholeKind]: { kind: K; value: Stored<PartOf<K>> } }[WholeKind];

/** A record with its item and step as plain shapes: what the plumbing loops over. */
export type AnyRecord = ItemRecord<{ kind: string }, { kind: string }>;

/** A part stored whole as a record of one item, named by its kind. */
function wholeRecord(whole: AnyWhole): AnyRecord {
  const { kind } = whole;
  const part = partOf(whole);
  return {
    kind,
    description: whole.description,
    schema: () => whole.schema,
    key: () => kind,
    list: (from, to) => (bothHold(from, to, kind) ? [{ kind }] : []),
    valueAt: (image) => image[part],
    withValue: (image, _item, value) => ({ ...image, [part]: value }) as KeyboardImage,
    same: (a, b) => sameItem(kind, a, b),
    plan(from, to) {
      const [before, after] = [from[part], to[part]];
      if (!bothHold(from, to, kind) || sameItem(kind, before, after)) return [];
      return [{ phase: phaseOf(kind, before, after), step: { kind, value: after } }];
    },
    steps: [kind],
    write: (session, step) => whole.write(session, (step as WholeStep).value as never),
    ...(whole.words ? { words: (step: { kind: string }) => whole.words!((step as WholeStep).value as never) } : {}),
    ...(whole.remapLayers ? { remapValue: (value: unknown, mapping: LayerMapping) => whole.remapLayers!(value as never, mapping) } : {}),
    review: () => ({ area: whole.review }),
    ...(whole.place ? { file: whole.place } : {}),
    ...(whole.count ? { count: (_item: unknown, before: unknown, after: unknown) => whole.count!(before as never, after as never) } : {}),
  };
}

/** Every record, in write order within its phase. */
export const ITEM_RECORDS: readonly AnyRecord[] = [
  ...(BEFORE_WHOLE as readonly AnyRecord[]),
  ...WHOLE_ITEMS.map(wholeRecord),
  ...(AFTER_WHOLE as readonly AnyRecord[]),
];

const BY_KIND = new Map(ITEM_RECORDS.map((record) => [record.kind, record]));
const BY_STEP = new Map(ITEM_RECORDS.flatMap((record) => record.steps.map((step) => [step, record] as const)));

/** The record of a kind of item, when it has one. */
export function itemRecordOf(kind: string): AnyRecord | undefined {
  return BY_KIND.get(kind);
}

/** The record that writes a kind of step, when one does. */
export function stepRecordOf(kind: string): AnyRecord | undefined {
  return BY_STEP.get(kind);
}

/** The parts of an image the records define, after a layer move: the indexed
 *  items move with their layers, the whole parts name the moved layers. */
export function relayered(image: KeyboardImage, move: LayerMove): Partial<KeyboardImage> {
  const out: Partial<KeyboardImage> = { ...remapWholeItems(image, move.mapping) };
  for (const record of INDEXED) if ("relayer" in record) Object.assign(out, record.relayer(image, move));
  return out;
}
