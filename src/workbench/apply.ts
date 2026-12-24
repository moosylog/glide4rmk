// Applying an operation (ADR 0019): run it on what you want, let Guard judge
// the result, make it one commit (one Undo step), and let the mode decide when
// the keyboard is written: in Draft on Send, in Live at once through Send's
// path. In Live it is all or nothing: a send that stops part-way is put back,
// unless the keyboard can no longer be read; then the change stays in the draft.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { deviceOf } from "../model/device-state";
import { runOperation, type InputOf, type OperationFacts, type OperationName } from "../operations";
import { applyPatch, knownImage, leftOutWords, patchBetween, withValues, type KeyboardImage, type SyncItem } from "../sync";
import { sendStaged } from "./draft/send";
import type { IoContext } from "./io";
import { destinationOf, refused, SENDING, type IoResult, type IoWriteResult, type Refusal } from "./io-result";
import { movedSince } from "./guard-io";
import type { Ref } from "../domain";
import type { BehaviorLabels } from "../model/behavior-labels";
import { notesIn, type LayoutNotes } from "../config/layout-notes";
import { notesChange, notesOf, notesPutBack } from "./notes";
import { busyOf } from "../model/busy-state";
import { inDraft } from "../model/link-state";

/** Guard's say on a change from what you want now to `after` (`guardOf`, the
 *  io's default); `passEverything` lets everything go ahead, for tests that ask for it.
 *  `ask: false`: only a stop counts (Send's check). */
export type Judge = (before: KeyboardImage, after: KeyboardImage, options?: JudgeOptions) => Promise<IoResult>;

export interface JudgeOptions {
  ask?: boolean;
  /** Behaviors the person has just agreed to remove, though they are in use: not asked about twice. */
  removing?: readonly Ref[];
  /** The behavior and combo names before and after, when the change gives them. */
  labels?: readonly [BehaviorLabels, BehaviorLabels];
}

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

/** A change to commit, as made from the workbench it was asked of. */
export type Made = ({ ok: true; image: KeyboardImage } & CommitOptions) | Refusal;

/** Makes what `make` gives what you want, as one commit; in Live the keyboard
 *  follows. `make` is asked again when the layout changed while Guard judged,
 *  so a commit never drops another change (ADR 0116). */
export async function commitImage(context: IoContext, make: (state: WorkbenchState) => Made, options?: JudgeOptions): Promise<IoWriteResult> {
  const { getState, dispatch } = context;
  let said: string[] = [];
  const went = (): IoWriteResult => ({ ok: true, went: destinationOf(context.session.kind === "offline", inDraft(getState())), ...(said.length > 0 ? { notes: said } : {}) });
  for (;;) {
    if (busyOf(getState()).batchBusy) return SENDING;
    const state = getState();
    const made = make(state);
    if (!made.ok) return made;
    const { layerOrder, notes } = made;
    // A key this keyboard would take for another one is left as it was, and said (ADR 0132).
    const { value: image, left } = knownImage(made.image, patchBetween(state.want, made.image), context.cols, context.features.extendedKeys);
    const change = patchBetween(state.want, image);
    said = leftOutWords(left);
    if (left.length > 0 && change.length === 0) return refused("unsupported", said[0]);
    const labels = notes?.labels && ([state.notes.labels, notes.labels] as const);
    if (change.length === 0) {
      // A change only to the layout's notes (names, descriptions, modules): nothing
      // for the keyboard, and Guard looks at it only when it names something.
      if (!notesChange(state, notes)) return went();
      if (labels) {
        const pass = await context.judge(state.want, image, { ...options, labels });
        if (!pass.ok) return pass;
        if (movedSince(state, getState())) continue;
      }
      dispatch({ type: "commit", image, notes });
      return went();
    }
    const pass = await context.judge(state.want, image, { ...options, labels });
    if (!pass.ok) return pass;
    if (busyOf(getState()).batchBusy) return SENDING;
    if (movedSince(state, getState())) continue;
    const notesBefore = notesOf(getState());
    dispatch({ type: "commit", image, layerOrder, notes });
    if (inDraft(getState())) return went();

    const notesAfter = notesOf(getState());
    const send = () => sendStaged(context, { settingNow: change.map(({ item }) => item) });
    const sent = await send();
    if (sent.ok) return went();
    // What reached the keyboard is not known, so nothing can be put back: the
    // change stays in the draft, and Send writes what is left of it.
    if (sent.unread) return refused(sent.reason, sent.linkClosed ? sent.message : `${sent.message}; the change is kept in the draft`);
    // Live is all or nothing: what the change set goes back, joined to the same
    // step, and the keyboard with it.
    const undone = notesPutBack(notesBefore, notesAfter, notesOf(getState()));
    dispatch({ type: "commit", image: applyPatch(getState().want, change, "before"), join: true, notes: undone });
    const back = await send();
    return refused(sent.reason, back.ok ? `${sent.message}; nothing was changed` : `${sent.message}; putting it back failed too: ${back.message}`);
  }
}

/** The layout notes an operation's result changed; none when it changed none. */
export function notesOfResult(result: Partial<LayoutNotes>): Partial<LayoutNotes> | undefined {
  const notes = notesIn(result);
  return Object.keys(notes).length > 0 ? notes : undefined;
}

/** Runs an operation on what you want and commits its result. */
export function applyOperation<Name extends OperationName>(context: IoContext, name: Name, input: InputOf<Name>, options?: JudgeOptions): Promise<IoWriteResult> {
  let said: string[] | undefined;
  return commitImage(context, (state) => {
    const result = runOperation(name, state.want, input, factsOf(state, context));
    if (!result.ok) return result.input ? { ...refused("invalid", result.message), input: result.input } : refused("invalid", result.message);
    said = result.notes;
    return { ok: true, image: result.image, layerOrder: result.layerOrder, notes: notesOfResult(result) };
  }, options).then((done) => (done.ok && said ? { ...done, notes: [...said, ...(done.notes ?? [])] } : done));
}

/** A Live edit of single values (a key, a slot, a setting): one commit, judged
 *  by Guard and sent at once through Send's path (fresh read, three-way check,
 *  read back), all or nothing. */
export function commitValues(context: IoContext, values: ReadonlyArray<{ item: SyncItem; value: unknown }>): Promise<IoWriteResult> {
  return commitImage(context, (state) => ({ ok: true, image: withValues(state.want, values) }));
}
