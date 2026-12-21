// Applying an operation (ADR 0019): run it on what you want, let Guard judge
// the result, make it one commit (one Undo step), and let the mode decide when
// the keyboard is written: in Draft on Send, in Live at once through Send's
// path. In Live it is all or nothing: a send that stops part-way is put back,
// unless the keyboard can no longer be read; then the change stays in the draft.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { deviceOf } from "../model/device-state";
import { runOperation, type InputOf, type OperationFacts, type OperationName } from "../operations";
import { applyPatch, patchBetween, withValues, type KeyboardImage, type SyncItem } from "../sync";
import { sendStaged } from "./draft/send";
import type { IoContext } from "./io";
import { destinationOf, refused, SENDING, type IoResult, type IoWriteResult } from "./io-result";
import type { LayoutNotes } from "../model/history";
import { notesChange, notesOf } from "./notes";
import { busyOf } from "../model/busy-state";
import { inDraft } from "../model/link-state";

/** Guard's say on a change from what you want now to `after` (`guardOf`, the
 *  io's default); `passEverything` lets everything go ahead, for tests that ask for it.
 *  `ask: false`: only a stop counts (Send's check). */
export type Judge = (before: KeyboardImage, after: KeyboardImage, options?: { ask?: boolean }) => Promise<IoResult>;

export const passEverything: Judge = async () => ({ ok: true });

/** What the keyboard is but does not store, as the operations need it. */
export function factsOf(state: WorkbenchState, context: Pick<IoContext, "cols" | "features" | "ledNodes">): OperationFacts {
  return {
    board: context.features.board,
    bleProfiles: context.features.bleProfiles,
    cols: context.cols,
    sceneCapacity: context.features.sceneCapacity,
    sceneStyleCapacity: context.features.sceneStyleCapacity,
    ruleCapacity: context.features.conditionalSceneCapacity,
    activeLayers: deviceOf(state).activeLayers.filter((layer) => layer !== state.want.defaultLayer),
    compiledScenes: state.reports.lighting.compiledScenes,
    compiledRules: state.reports.lighting.conditionalScenes,
    ledNodes: context.ledNodes,
    labels: state.notes.labels,
    decorations: state.notes.decorations,
    macroSpace: context.features.macroSpace,
    holdTriggerCapacity: context.features.holdTriggerCapacity,
  };
}

/** Which half of a split board each LED is on: a lock or battery light watches its own half. */
export function ledNodesOf(bundle: Pick<ConnectedBundle, "caps" | "model">): Record<number, number> {
  const nodes: Record<number, number> = {};
  if (!bundle.caps.is_split) return nodes;
  for (const key of bundle.model.keys) if (key.ledId !== undefined && key.address?.startsWith("RH")) nodes[key.ledId] = 1;
  return nodes;
}

export interface CommitOptions {
  /** A layer rewrite's order (destination → source slot): the layer on show follows. */
  layerOrder?: number[];
  /** The layout notes after the change, those it changed (labels: ADR 0020; modules: ADR 0028). */
  notes?: Partial<LayoutNotes>;
}

/** Makes `after` what you want, as one commit; in Live the keyboard follows. */
export async function commitImage(context: IoContext, after: KeyboardImage, options: CommitOptions = {}): Promise<IoWriteResult> {
  const { getState, dispatch } = context;
  if (busyOf(getState()).batchBusy) return SENDING;
  const went = (): IoWriteResult => ({ ok: true, went: destinationOf(context.session.kind === "offline", inDraft(getState())) });
  const before = getState().want;
  const notesBefore = notesOf(getState());
  const change = patchBetween(before, after);
  if (change.length === 0) {
    // A change only to the layout's notes (names, descriptions, modules): nothing for Guard or the keyboard.
    if (notesChange(getState(), options.notes)) dispatch({ type: "commit", image: after, notes: options.notes });
    return went();
  }
  const pass = await context.judge(before, after);
  if (!pass.ok) return pass;
  if (busyOf(getState()).batchBusy) return SENDING;
  dispatch({ type: "commit", image: after, layerOrder: options.layerOrder, notes: options.notes });
  if (inDraft(getState())) return went();

  const send = () => sendStaged(context, { settingNow: change.map(({ item }) => item) });
  const sent = await send();
  if (sent.ok) return went();
  // What reached the keyboard is not known, so nothing can be put back: the
  // change stays in the draft, and Send writes what is left of it.
  if (sent.unread) return refused(sent.reason, sent.linkClosed ? sent.message : `${sent.message}; the change is kept in the draft`);
  // Live is all or nothing: what the change set goes back, joined to the same
  // step, and the keyboard with it.
  dispatch({ type: "commit", image: applyPatch(getState().want, change, "before"), join: true, notes: notesBefore });
  const back = await send();
  return refused(sent.reason, back.ok ? `${sent.message}; nothing was changed` : `${sent.message}; putting it back failed too: ${back.message}`);
}

/** The layout notes an operation's result changed (labels: ADR 0020; decorations: ADR 0094); none when it changed none. */
export function notesOfResult(result: { labels?: LayoutNotes["labels"]; decorations?: LayoutNotes["decorations"] }): Partial<LayoutNotes> | undefined {
  if (!result.labels && !result.decorations) return undefined;
  return { ...(result.labels && { labels: result.labels }), ...(result.decorations && { decorations: result.decorations }) };
}

/** Runs an operation on what you want and commits its result. */
export function applyOperation<Name extends OperationName>(context: IoContext, name: Name, input: InputOf<Name>): Promise<IoWriteResult> {
  const state = context.getState();
  const result = runOperation(name, state.want, input, factsOf(state, context));
  if (!result.ok) return Promise.resolve(result.input ? { ...refused("invalid", result.message), input: result.input } : refused("invalid", result.message));
  return commitImage(context, result.image, { layerOrder: result.layerOrder, notes: notesOfResult(result) }).then((done) =>
    done.ok && result.notes ? { ...done, notes: result.notes } : done,
  );
}

/** A Live edit of single values (a key, a slot, a setting): one commit, judged
 *  by Guard and sent at once through Send's path (fresh read, three-way check,
 *  read back), all or nothing. */
export function commitValues(context: IoContext, values: ReadonlyArray<{ item: SyncItem; value: unknown }>): Promise<IoWriteResult> {
  return commitImage(context, withValues(context.getState().want, values));
}
