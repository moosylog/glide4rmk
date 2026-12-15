// What one kind of stored item is, said once (todo 71, ADR 0076): its part of
// the image, how it is read and written, when a send writes it, how a layer
// move rewrites it, where Review & send counts it, its key in a layout file
// and what it is, in words. The write path, the draft, the layer planner and
// the file import and export go through the record, so a new item is a record
// and its session call. Pure: the read and write take the session they use.

import type { CapabilityId } from "../../capabilities/types";
import type { LayerMapping } from "../../model/layer-mapping";
import type { Schema } from "../../model/schema";
import type { RynkSession } from "../../session/types";
import type { DeviceCapabilities } from "../../model/wire";
import type { KeyboardImage } from "../image";
import type { FilePlace } from "./indexed";

/** Where Review & send counts a drafted item (workbench/draft/changes.ts). */
export type ReviewArea =
  | "keys"
  | "encoders"
  | "combos"
  | "morse"
  | "forks"
  | "macros"
  | "layers"
  | "profiles"
  | "pointing"
  | "settings"
  | "lighting"
  | "lightRules"
  | "lightingControls";

/** When a send writes an item: before the keys that may use it, with them, or
 *  after the keys stop using it (docs/specs/sync.md, Write order). */
export type WritePhase = "create" | "change" | "remove";

/** A part's value as a write takes it: null only where null is a value (`nullIsValue`). */
export type Stored<K extends keyof KeyboardImage> = Exclude<KeyboardImage[K], undefined>;

/** The keyboard's sizes a read or a file check needs. */
export type ReadCaps = Pick<DeviceCapabilities, "macro_space_size" | "max_macros">;

/** What a file's value is checked against: the slot counts the read found, and the keyboard's sizes. */
export interface FileLimits {
  sizes: Partial<Record<string, number>>;
  /** With the slot counts of the tables keys address by index. */
  caps: ReadCaps & Pick<DeviceCapabilities, "max_morses" | "max_combos" | "max_forks">;
}

/** A part of the image stored as one item, written whole. `I` is its item's
 *  kind, which is the part's name unless the item was named before it had a
 *  record (`macros` for `macroOps`): a kept draft names items by kind. */
export type WholeItem<K extends keyof KeyboardImage, I extends string = K> = WholeBody<K> & { kind: I } & ([I] extends [K] ? { part?: never } : { part: K });

export interface WholeBody<K extends keyof KeyboardImage> {
  /** What it is, for a caller that lists what a keyboard stores. */
  description: string;
  /** What it holds, as JSON Schema (ADR 0078): what a caller reads and gives. */
  schema: Schema<Stored<K>>;
  /** The keyboard function it belongs to (`capabilities/types.ts`). A part not
   *  read only when asked for (`read.asked`) is read only where the keyboard has
   *  it, when its read says how to tell (`sync/read.ts`, `CAPABILITY_FLAGS`); it
   *  then takes `read.unread`, or `read.empty`, where the keyboard has not. */
  capability?: CapabilityId;
  read: {
    /** The words a failed read is reported in. */
    label: string;
    /** Whether the firmware may lack it: a failure that says so is no fault. */
    optional: boolean;
    /** Its value, and how many slots the keyboard has for it where the read says. */
    run(session: RynkSession, caps: () => Promise<ReadCaps>): Promise<{ value: KeyboardImage[K]; size?: number }>;
    /** Its value when a tolerated read failed, or when it was not asked for. */
    empty: KeyboardImage[K];
    /** Its value when it was not asked for, where that differs from `empty`
     *  (the macro region: absent unread, empty when its read failed). */
    unread?: KeyboardImage[K];
    /** Read only when the caller asks for it by its kind (`ImageFeatures`): a
     *  part some firmware lacks, absent when not read. */
    asked?: true;
    /** Opening a keyboard takes it from the keyboard's reports (the lighting
     *  reports, the scene status), which it reads anyway: the connect read does
     *  not read it again (ADR 0075). */
    fromReports?: true;
  };
  write(session: RynkSession, value: Stored<K>): Promise<void>;
  /** Whether two values are the same item; by default the same value. */
  same?(a: KeyboardImage[K], b: KeyboardImage[K]): boolean;
  /** What a write carries, for a message about a write that failed there; "A change (kind)" by default. */
  words?(value: Stored<K>): string;
  /** When a send writes it. */
  phase: WritePhase;
  /** When it depends on the change: a macro region that only drops macros from its end goes after the keys. */
  phaseOf?(from: NonNullable<KeyboardImage[K]>, to: NonNullable<KeyboardImage[K]>): WritePhase;
  /** Null is a value to write (no overlay effect), not a part that could not be read. */
  nullIsValue?: true;
  /** Its value with every layer it names moved; throws naming it when one is deleted. */
  remapLayers?(value: NonNullable<KeyboardImage[K]>, mapping: LayerMapping): NonNullable<KeyboardImage[K]>;
  review: ReviewArea;
  /** How much a change counts in Review & send; one by default (the rules: the LEDs they change). */
  count?(before: KeyboardImage[K] | undefined, after: KeyboardImage[K] | undefined): number;
  /** What it works with: a layout for a board without it keeps none (a pointing
   *  device's settings on a board without trackpads). */
  needs?: "pointing";
  /** Its place in a layout file outside the behaviors section: keys of the
   *  lighting section, several of which may make up the part (brightness and
   *  background), with what an export writes and what an import does
   *  (`FilePlace`, as an item named by index has). */
  place?: FilePlace;
  /** Its place in a layout file's behaviors section, where one key is the whole part. */
  file?: {
    section: "behaviors";
    key: string;
    /** What one entry is called (its plural adds an s), or the part when it is no list. */
    noun: string;
    /** What the part is called in a skipped line, where its plural noun does not say it ("macros", for macro slots). */
    title?: string;
    /** Why a file's value is skipped when the keyboard's side was not read, where not "unsupported by this keyboard". */
    unread?: string;
    /** What the part is called, for a person ("the …"). */
    name: string;
    /** The file's entries may not outnumber the slots the read found. */
    sized?: boolean;
    /** Whether MoErgo JSON keeps it: that format holds the behaviors keys name, not keyboard settings. */
    moergoJson: boolean;
    /** Why a file's value does not fit this keyboard, beyond its slots; null when it does. */
    check?(value: NonNullable<KeyboardImage[K]>, limits: FileLimits): string | null;
  };
}
