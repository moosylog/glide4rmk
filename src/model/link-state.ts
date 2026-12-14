// How an open workbench reaches the keyboard: Draft or Live (ADR 0010), what
// is being written and why the last write failed (model/busy-state.ts), and the
// try-out lights waiting for or on the keyboard's overlay. Never drafted, never
// sent, outside the history (ADR 0074). Pure.
//
// The mode is set only by `io.setLive` (workbench/io.ts), through the `linkMode`
// action, which no screen dispatches (src/architecture/dispatching.ts).

import type { LightingOverlayCell } from "./wire";
import type { BusyFlags } from "./busy-state";

/** Draft: edits change what you want, and Send writes the difference. Live:
 *  each edit is written at once. */
export type LinkMode = "draft" | "live";

export interface Link {
  mode: LinkMode;
  /** What is being written and why the last write failed: read through `busyOf`. */
  busy: BusyFlags;
  /** Try-out lights as wanted, keyed by LED id: the overlay, never stored and
   *  outside the draft and the history; `io` sends them after a short pause.
   *  Follows the reported overlay while nothing waits to be sent. */
  tryOut: Record<number, LightingOverlayCell>;
}

/** Whether edits wait in the draft for Send (Draft) rather than being written at once (Live). */
export function inDraft(state: { readonly link: Pick<Link, "mode"> }): boolean {
  return state.link.mode === "draft";
}

/** The try-out lights as wanted, keyed by LED id. */
export function tryOutOf(state: { readonly link: Pick<Link, "tryOut"> }): Record<number, LightingOverlayCell> {
  return state.link.tryOut;
}

/** The state with these parts of its link set. */
export function withLink<S extends { readonly link: Link }>(state: S, parts: Partial<Link>): S {
  return { ...state, link: { ...state.link, ...parts } };
}
