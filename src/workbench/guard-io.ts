// GLIDE4RMK Guard at the one door every write goes through: the io (ADR 0011).
// A key, a slot, an encoder, the default layer and an Undo or Redo are judged
// by the io's judge before they are made, in Live and in Draft, whoever calls:
// the screen gives the judge its voice (ui/guard/guardIo.ts); any other caller
// (a Flow, a test, later WebMCP) gets `guardOf`'s plain one, where a change
// that needs a yes is refused. Send checks the draft again, stops only, so
// nothing broken reaches the keyboard. A key the keyboard already holds is not
// sent at all (ADR 0012).

import { patchBetween, withValues, type SyncItem } from "../sync";
import type { IoContext, IoWriteResult } from "./io";
import { travelled } from "./draft/base";

type Judging = Pick<IoContext, "getState" | "judge">;

/** Guard's say on setting these items in what you want. */
export function judgeValues(context: Judging, values: ReadonlyArray<{ item: SyncItem; value: unknown }>): Promise<IoWriteResult> {
  const before = context.getState().want;
  const after = withValues(before, values);
  return patchBetween(before, after).length === 0 ? Promise.resolve({ ok: true }) : context.judge(before, after);
}

/** Guard's say on an Undo or Redo: what it would make is judged like any edit. */
export function judgeTravel(context: Judging, direction: "undo" | "redo"): Promise<IoWriteResult> {
  const state = context.getState();
  const after = travelled(state, direction);
  return after ? context.judge(state.want, after.want) : Promise.resolve({ ok: true });
}

/** Send's check: each change was judged when it was made, so only a stop
 *  counts here, such as a draft kept from an older session. */
export function judgeSend(context: Judging): Promise<IoWriteResult> {
  const state = context.getState();
  return context.judge(state.base, state.want, { ask: false });
}
