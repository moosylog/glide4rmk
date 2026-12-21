// The shape of an open workbench: what a connect bundle holds, the state the
// reducer keeps, and the actions that change it. Pure types: the reducer and io
// that use them are in this folder (ADR 0017). What the screen shows (`View`)
// is plain data in model/view-types.ts.

import type {
  ComboDefinition,
  Fork,
  LightingOverlayCell,
  LightingState,
  Morse,
} from "../model/wire";

import type { KeyboardImage, PatchEntry, SyncItem } from "../sync";
import type { History } from "./history-types";
import type { Mode, Selection, View } from "../model/view-types";
import type { LayoutNotes } from "../model/history";
import type { BusyFlags } from "../model/busy-state";
import type { Link, LinkMode } from "../model/link-state";
import type { ReportedPart, Reports } from "../model/reports";

/** The slot tables: combos, morse (tap patterns) and forks. */
export type SlotKind = "combos" | "morse" | "forks";

export type SlotValueOf<K extends SlotKind> = K extends "combos"
  ? ComboDefinition
  : K extends "morse"
    ? Morse
    : Fork;

export interface WorkbenchState {
  /** What the keyboard (or the file) held at the last read, read-back or save. */
  base: KeyboardImage;
  /** What you want; the draft is its difference from `base` (ADR 0018, 0058).
   *  Every edit, commit, Undo and read sets it (`withWant`, workbench/draft/base.ts).
   *  The screens read it, or a selector in workbench/wanted.ts. */
  want: KeyboardImage;
  /** For each drafted item the keyboard changed after you did: the value your
   *  change was based on, which Send's three-way check starts from (ADR 0012). */
  basedOn: readonly { item: SyncItem; value: unknown }[];
  /** What the keyboard reported (model/reports.ts): its lighting reports and
   *  device reports, never drafted or sent; read through `lightingReportsOf`,
   *  `deviceOf` and the selectors in workbench/wanted.ts. */
  reports: Reports;
  /** Every commit, for Undo and Redo, in Draft, Live and a file alike (ADR 0018). */
  history: History;
  /** What the layout keeps beside the keys, never sent (`LayoutNotes`, model/history.ts):
   *  the behaviors' names and descriptions (ADR 0020), the add-on modules it turns on
   *  (ADR 0028) and the key groups the person marked (ADR 0057). */
  notes: LayoutNotes;
  /** How this workbench reaches the keyboard (model/link-state.ts): Draft or
   *  Live (ADR 0010), set only by `io.setLive`; what is busy (`busyOf`); the
   *  try-out lights (`tryOutOf`). Never drafted or sent. */
  link: Link;
  /** What the screen shows (`View`): the only part a screen dispatches. */
  view: View;
}

/** One staged parameter write: an ordinal within one effect's list. */
export interface ExtensionParamWrite {
  effect: number;
  index: number;
  value: number;
}

export type WorkbenchAction =
  /** The section and/or the layer on show; a new section clears the selection and the hover. */
  | { type: "show"; mode?: Mode; layer?: number }
  | { type: "select"; selection: Selection | null }
  /** Keys join or leave the keys selected on the keymap. */
  | { type: "selectKeys"; keys: ReadonlyArray<{ row: number; col: number }>; how: "add" | "remove" }
  /** Undo or Redo: what you want takes the step back or again. */
  | { type: "historyTravel"; direction: "undo" | "redo" }
  /** A Paint stroke opens (pointer down) or closes: its changes are one step.
   *  Dispatched only by `io.beginStroke` and `io.endStroke`. */
  | { type: "historyStroke"; open: boolean }
  /** Draft or Live; dispatched only by `io.setLive`, which asks nothing and refuses
   *  leaving Draft while it holds edits. */
  | { type: "linkMode"; mode: LinkMode }
  /** Everything you want set back to what the keyboard holds. */
  | { type: "batchDiscard" }
  /** Draft edits of any stored item: these items as you want them; the keyboard is not written. */
  | { type: "wantSet"; values: Array<{ item: SyncItem; value: unknown }> }
  /** An operation's result (ADR 0019): what you want, whole, as one step; `join`
   *  puts it in the last step (Live putting back a send that failed); a layer
   *  rewrite's `layerOrder` (destination → source slot) moves the layer on show with it. */
  | { type: "commit"; image: KeyboardImage; join?: boolean; layerOrder?: number[]; notes?: Partial<LayoutNotes> }
  /** Layout notes kept for this keyboard or read from a file (labels: ADR 0020,
   *  without those on empty slots; modules: ADR 0028): no step. */
  | { type: "notesLoaded"; notes: Partial<LayoutNotes> }
  /** Layout notes changed alone (an add-on turned on or off): one step. */
  | { type: "notesSet"; notes: Partial<LayoutNotes> }
  /** A kept draft put back: each item based on `before`, wanted as `after`. */
  | { type: "draftRestore"; patch: PatchEntry[] }
  /** Items read from the keyboard: the base holds these values now, and what
   *  you want follows where you had not changed it; no step. `wrote`: the items
   *  a send wrote before this read, now based on it (ADR 0012). `replaces`: the
   *  items whose drafted value the read takes too (a pointing reload, which
   *  drops its draft). */
  | { type: "read"; values: Array<{ item: SyncItem; value: unknown }>; wrote?: SyncItem[]; replaces?: SyncItem[] }
  /** Try-out lights: changed here, sent (the overlay now holds `cells`), cleared, or not sent. */
  | { type: "tryOutSet"; cells: LightingOverlayCell[]; erase: number[] }
  | { type: "tryOutSent"; state: LightingState; cells: LightingOverlayCell[] }
  | { type: "tryOutCleared"; state: LightingState }
  | { type: "tryOutFailed"; error: string }
  | { type: "hoverLeds"; leds: number[] | null }
  /** What is being written, how far it has got, and why a write failed
   *  (model/busy-state.ts, `started`/`finished`): the flags that changed; no step. */
  | { type: "busy"; busy: Partial<BusyFlags> }
  /** What the keyboard reported: the part it carries (model/reports.ts); no step. */
  | { type: "reported"; part: ReportedPart };
