// How an open workbench reaches the keyboard: Draft or Live (ADR 0010), what
// is being written and why the last write failed (model/busy-state.ts). Never
// drafted, never sent, outside the history (ADR 0074). Pure.
//
// The mode is set only by `io.setLive` (workbench/io.ts), through the `linkMode`
// action, which no screen dispatches (src/architecture/dispatching.ts).

import type { BusyFlags } from "./busy-state";

/** Draft: edits change what you want, and Send writes the difference. Live:
 *  each edit is written at once. */
export type LinkMode = "draft" | "live";

export interface Link {
  mode: LinkMode;
  /** What is being written and why the last write failed: read through `busyOf`. */
  busy: BusyFlags;
}

/** Whether edits wait in the draft for Send (Draft) rather than being written at once (Live). */
export function inDraft(state: { readonly link: Pick<Link, "mode"> }): boolean {
  return state.link.mode === "draft";
}

/** The state with these parts of its link set. */
export function withLink<S extends { readonly link: Link }>(state: S, parts: Partial<Link>): S {
  return { ...state, link: { ...state.link, ...parts } };
}
