// What the workbench is busy writing, and why the last write of each kind
// failed: Send, a layer operation, a lighting transaction, the pointing
// configuration. Never drafted, never sent, outside the history
// (docs/adr/0032-workbench-state-groups.md); kept in the link (model/link-state.ts). Pure.

/** How far a write has got: step `step` of `steps` is being written; while
 *  it is the layer lights, `cells` says how many of them have not reached
 *  the keyboard yet (`left` 0: they all have, and the keyboard is storing them). */
export interface WriteProgress {
  step: number;
  steps: number;
  cells?: { left: number; total: number };
}

export interface BusyFlags {
  /** Send is writing the draft to the keyboard. */
  batchBusy: boolean;
  /** How far that send has got; null before its writes start and once it is done. */
  sendProgress: WriteProgress | null;
  /** Why the last send left changes in the draft; null once it left none, and
   *  after the next edit. */
  batchError: string | null;
  layerBusy: boolean;
  layerError: string | null;
  lightingBusy: boolean;
  lightingError: string | null;
  pointingBusy: boolean;
  /** Why the last pointing read or write failed (the read at connect included). */
  pointingError: string | null;
}

/** The kinds of write the flags follow: each has its `…Busy` and `…Error` flag. */
export type BusyKind = "batch" | "layer" | "lighting" | "pointing";

/** A write of `kind` starts: busy, its last error cleared (a send also its progress). */
export function started(kind: BusyKind): Partial<BusyFlags> {
  return { [`${kind}Busy`]: true, [`${kind}Error`]: null, ...(kind === "batch" ? { sendProgress: null } : {}) };
}

/** A write of `kind` is over: not busy, and why it failed (null: it did not). */
export function finished(kind: BusyKind, error: string | null): Partial<BusyFlags> {
  return { [`${kind}Busy`]: false, [`${kind}Error`]: error, ...(kind === "batch" ? { sendProgress: null } : {}) };
}

/** The busy and error flags, as screens and io read them. */
export function busyOf(state: { readonly link: { readonly busy: BusyFlags } }): BusyFlags {
  return state.link.busy;
}

/** The flags with `parts` set. */
export function withBusy<S extends { readonly link: { readonly busy: BusyFlags } }>(state: S, parts: Partial<BusyFlags>): S {
  return { ...state, link: { ...state.link, busy: { ...state.link.busy, ...parts } } };
}
