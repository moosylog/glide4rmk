// What one kind of stored item is, said once (todo 71, ADR 0076): its part of
// the image, how it is read and written, when a send writes it, how a layer
// move rewrites it, where Review & send counts it, its key in a layout file
// and what it is, in words. The write path, the draft, the layer planner and
// the file import and export go through the record, so a new item is a record
// and its session call. Pure: the read and write take the session they use.

import type { LayerMapping } from "../../model/layer-mapping";
import type { RynkSession } from "../../session/types";
import type { KeyboardImage } from "../image";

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

/** A part of the image stored as one item, written whole. */
export interface WholeItem<K extends keyof KeyboardImage> {
  /** Its part of the image, and its item's kind: one item, the part whole. */
  kind: K;
  /** What it is, for a caller that lists what a keyboard stores. */
  description: string;
  read: {
    /** The words a failed read is reported in. */
    label: string;
    /** Whether the firmware may lack it: a failure that says so is no fault. */
    optional: boolean;
    /** Its value, and how many slots the keyboard has for it where the read says. */
    run(session: RynkSession): Promise<{ value: KeyboardImage[K]; size?: number }>;
    /** Its value when a tolerated read failed, or when it was not asked for. */
    empty: KeyboardImage[K];
    /** Read only when the caller asks for it (`ImageFeatures`): by its kind
     *  (`true`; a part some firmware lacks, absent when not read), or by the
     *  flag that says the keyboard has it (it then takes `empty` unread). */
    asked?: true | "pointingSupported" | "lightingOutputSupported";
    /** Opening a keyboard takes it from the keyboard's reports (the lighting
     *  reports, the scene status), which it reads anyway: the connect read does
     *  not read it again (ADR 0075). */
    fromReports?: true;
  };
  write(session: RynkSession, value: Stored<K>): Promise<void>;
  /** Whether two values are the same item; by default the same value. */
  same?(a: KeyboardImage[K], b: KeyboardImage[K]): boolean;
  phase: WritePhase;
  /** Null is a value to write (no overlay effect), not a part that could not be read. */
  nullIsValue?: true;
  /** Its value with every layer it names moved; throws naming it when one is deleted. */
  remapLayers?(value: NonNullable<KeyboardImage[K]>, mapping: LayerMapping): NonNullable<KeyboardImage[K]>;
  review: ReviewArea;
  /** What it works with: a layout for a board without it keeps none (a pointing
   *  device's settings on a board without trackpads). */
  needs?: "pointing";
  /** Its place in a layout file. */
  file?: {
    section: "behaviors";
    key: string;
    /** What one entry is called (its plural adds an s), or the part when it is no list. */
    noun: string;
    /** What the part is called, for a person ("the …"). */
    name: string;
    /** The file's entries may not outnumber the slots the read found. */
    sized?: boolean;
    /** Whether MoErgo JSON keeps it: that format holds the behaviors keys name, not keyboard settings. */
    moergoJson: boolean;
    /** Why a file's value does not fit this keyboard, beyond its slots; null when it does. */
    check?(value: NonNullable<KeyboardImage[K]>, sizes: Partial<Record<string, number>>): string | null;
  };
}
