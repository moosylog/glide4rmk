// GLIDE4RMK Guard at the one door every write goes through: the io (ADR 0011).
// A key, a slot, an encoder, the default layer, an Undo or Redo and every edit
// of what you want that is not a commit (Paint, a layer's lights, rules,
// pointing, the lighting controls in Draft, discarding a group, restoring a
// kept draft: `judgedEdit`) are judged by the io's judge before they are made,
// in Live and in Draft, whoever calls:
// the screen gives the judge its voice (ui/guard/guardIo.ts); any other caller
// (a Flow, a test, later WebMCP) gets `guardOf`'s plain one, where a change
// that needs a yes is refused. Send checks the draft again, stops only, so
// nothing broken reaches the keyboard. A key the keyboard already holds is not
// sent at all (ADR 0012).

import { knownPatch, leftOutWords, patchBetween, valueAt, type PatchEntry } from "../sync";
import type { WorkbenchAction, WorkbenchState } from "./state";
import { sameValue } from "../model/deep-equal";
import { busyOf } from "../model/busy-state";
import { inDraft } from "../model/link-state";
import type { IoContext, IoResult, IoWriteResult } from "./io";
import { destinationOf, refused, SENDING } from "./io-result";
import { travelled } from "./draft/base";
import { makeWorkbenchReducer } from "./reducer";

type Judging = Pick<IoContext, "getState" | "judge">;

/** Whether what an edit is made from (what you want, and the notes) changed
 *  since `before`: another call, or a change made while Guard's question was
 *  open. What was made from `before` would then drop it, so it is made and
 *  judged again (ADR 0116). */
export const movedSince = (before: WorkbenchState, now: WorkbenchState): boolean =>
  patchBetween(before.want, now.want).length > 0 || !sameValue(before.notes, now.notes);

/** The one path for an edit of what you want that is not a commit:
 *  refused while Send runs (`SENDING`), what the reducer would make of `actions`
 *  judged as a key is, then the actions dispatched. Actions that carry values
 *  made from the state (a paint, a discard) are given as a function, asked again
 *  when the state moved under Guard. In Live they wait in the draft for Live's
 *  own send (workbench/host.ts). `judged: false` only for dropping the whole
 *  draft: what the keyboard holds is what it goes back to. */
export async function judgedEdit(
  context: Judging & Pick<IoContext, "dispatch" | "cols" | "session" | "features">,
  actions: readonly WorkbenchAction[] | (() => readonly WorkbenchAction[]),
  { judged = true }: { judged?: boolean } = {},
): Promise<IoWriteResult> {
  const { getState, dispatch } = context;
  for (;;) {
    if (busyOf(getState()).batchBusy) return SENDING;
    const before = getState();
    const { actions: made, left } = knownActions(typeof actions === "function" ? actions() : actions, before, context);
    const said = leftOutWords(left);
    if (left.length > 0 && made.length === 0) return refused("unsupported", said[0]);
    const after = judged ? made.reduce(makeWorkbenchReducer(), before) : before;
    if (patchBetween(before.want, after.want).length > 0) {
      const pass = await context.judge(before.want, after.want);
      if (!pass.ok) return pass;
      if (busyOf(getState()).batchBusy) return SENDING;
      if (movedSince(before, getState())) continue;
    }
    for (const action of made) dispatch(action);
    return { ok: true, went: destinationOf(context.session.kind === "offline", inDraft(getState())), ...(said.length > 0 ? { notes: said } : {}) };
  }
}

/** The actions without the keys this keyboard would take for others (ADR 0132);
 *  one that has nothing else to change drops out. */
function knownActions(
  actions: readonly WorkbenchAction[],
  { want }: WorkbenchState,
  { cols, features }: Pick<IoContext, "cols" | "features">,
): { actions: readonly WorkbenchAction[]; left: string[] } {
  const left: string[] = [];
  const known = (patch: readonly PatchEntry[]) => {
    const kept = knownPatch(patch, (item) => valueAt(want, item), cols, features.extendedKeys);
    left.push(...kept.left);
    return kept.left.length > 0 ? kept.value : null;
  };
  const made = actions.flatMap((action): WorkbenchAction[] => {
    if (action.type === "draftRestore") {
      const patch = known(action.patch);
      return patch === null ? [action] : patch.length > 0 ? [{ ...action, patch }] : [];
    }
    if (action.type !== "wantSet") return [action];
    const values = known(action.values.map(({ item, value }) => ({ item, before: undefined, after: value })));
    return values === null ? [action] : values.length > 0 ? [{ ...action, values: values.map(({ item, after }) => ({ item, value: after })) }] : [];
  });
  return { actions: made, left };
}

/** Guard's say on an Undo or Redo: what it would make is judged like any edit. */
export function judgeTravel(context: Judging, direction: "undo" | "redo"): Promise<IoResult> {
  const state = context.getState();
  const after = travelled(state, direction);
  return after ? context.judge(state.want, after.want) : Promise.resolve({ ok: true });
}

/** Send's check: each change was judged when it was made, so only a stop
 *  counts here, such as a draft kept from an older session. */
export function judgeSend(context: Judging): Promise<IoResult> {
  const state = context.getState();
  return context.judge(state.base, state.want, { ask: false });
}
