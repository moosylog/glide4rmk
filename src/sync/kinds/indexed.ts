// What one kind of stored item named by an index is, said once (todo 71, ADR
// 0077): how an item of it is named and listed, its value in an image, how two
// compare, what a send writes for a change (its steps, their phase), how a step
// is written, how a layer move rewrites it, where Review & send counts it and
// its place in a layout file. A part stored whole (types.ts) is the same shape
// with one item, so the item list, the planner, the writer, the layer rewrites
// and Review & send loop over one list of records (`ITEM_RECORDS`). Pure: the
// write takes the session it uses.

import type { CapabilityId } from "../../capabilities/types";
import type { LayerMapping } from "../../model/layer-mapping";
import type { CellProgress, RynkSession } from "../../session/types";
import type { KeyboardImage } from "../image";
import type { ReviewArea, WritePhase } from "./types";

/** A layer move as the layer planner makes it: destination slot to source slot
 *  (`order`, a slot it omits is cleared) and each kept source slot to its
 *  destination (`mapping`). */
export interface LayerMove {
  order: readonly number[];
  mapping: LayerMapping;
}

/** A step of a plan, with the phase a send writes it in. */
export interface PlannedStep<S> {
  phase: WritePhase;
  step: S;
}

/** Where a drafted item is counted in Review & send. */
export interface ReviewGroup {
  area: ReviewArea;
  /** The layer it is on, for an item tied to one. */
  layer?: number;
}

/** A file section an indexed item sits in: the top of the file, or its lighting section. */
export type FileSection = "top" | "lighting";

/** What a file's value did to what you want. */
export interface FileApplied {
  image: KeyboardImage;
  /** What it changed, for the import's summary; none when it changed nothing worth saying. */
  applied?: string;
  /** Why it was left out. */
  skipped?: string;
}

/** A kind of stored item. `I` is its item (`{ kind, …index }`), `S` the steps it is written in. */
export interface ItemRecord<I extends { kind: string }, S extends { kind: string }> {
  kind: I["kind"];
  /** What it is, for a caller that lists what a keyboard stores. */
  description: string;
  /** The keyboard function it belongs to, where the capabilities name one (`capabilities/types.ts`). */
  capability?: CapabilityId;
  /** Its name as a map key: `layerMetadata:2`. */
  key(item: I): string;
  /** The items to compare between two images, in a stable order. */
  list(from: KeyboardImage, to: KeyboardImage): I[];
  /** Its value in an image; undefined when the image does not hold it. */
  valueAt(image: KeyboardImage, item: I): unknown;
  /** The image with the item set to a value. */
  withValue(image: KeyboardImage, item: I, value: unknown): KeyboardImage;
  /** Whether two values are the same item; by default the same value. */
  same?(a: unknown, b: unknown): boolean;
  /** What a send writes so `from` (what the keyboard holds) holds `to`'s items of this kind. */
  plan(from: KeyboardImage, to: KeyboardImage, cols: number): PlannedStep<S>[];
  /** The kinds of step it is written in. */
  steps: readonly S["kind"][];
  write(session: RynkSession, step: S, onCells: CellProgress): Promise<void>;
  /** What a step carries, for a message about a write that failed there ("Layer 2's name"). */
  words?(step: S): string;
  /** How many cells a step writes one by one, where the keyboard reports them (the scene table). */
  cells?(step: S): number;
  /** Its value with every layer it names moved, where it names one; throws naming it when one is deleted. */
  remapValue?(value: unknown, mapping: LayerMapping): unknown;
  /** Its part of an image after a layer move: items tied to a layer move with it. */
  relayer?(image: KeyboardImage, move: LayerMove): Partial<KeyboardImage>;
  /** Where Review & send counts an item. */
  review(item: I): ReviewGroup;
  /** How much a change counts in Review & send; one by default (a layer's lights: the LEDs it changes). */
  count?(item: I, before: unknown, after: unknown): number;
  /** Its place in a layout file, where the record says it. */
  file?: {
    section: FileSection;
    key: string;
    /** What it is called, for a person ("the …"). */
    name: string;
    /** What an export writes; undefined says nothing (the keyboard keeps none). */
    out(image: KeyboardImage): unknown;
    /** What you want with the file's value put over it. */
    into(image: KeyboardImage, value: unknown): FileApplied;
  };
}

/** Its list of items, replaced in one place. */
export const replaced = <T,>(list: readonly T[], index: number, value: T): T[] => {
  const next = [...list];
  next[index] = value;
  return next;
};

export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
