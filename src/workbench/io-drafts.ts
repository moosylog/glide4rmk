// The io's edits to what you want that are not operations: Paint and erase
// (a stroke of them is one Undo step, `beginStroke` to `endStroke`),
// the condition rules and pointing being edited, and putting the draft back or
// dropping it. They change what you want only; in Draft, Send writes them, in
// Live the draft's own send does (ADR 0010, 0022). Each goes the one way every
// edit goes (`judgedEdit`): refused while Send runs, judged by Guard, then made
// (dropping the whole draft is refused while Send runs, but not judged).
// An edit for a surface the keyboard lacks (lighting, rules, pointing) is
// refused, so a screen on a board without it cannot put one in the draft.

import { discardValues, keptPatch } from "./draft/changes";
import { orderTakingBack } from "./draft/layer-change";
import { notesFollowing } from "../config/layout-notes";
import type { IoContext, IoWriteResult, WorkbenchIo } from "./io";
import { refused } from "./io-result";
import { judgedEdit } from "./guard-io";
import { layerLightsEdit, paintEdit } from "./lighting-drafts";
import { normalizePointingConfig } from "../model/pointing";
import { applyPatch, valueAt, type SyncItem } from "../sync";
import type { WorkbenchAction } from "./state";

type DraftIo = Pick<
  WorkbenchIo,
  "beginStroke" | "endStroke" | "paintLights" | "setLayerLights" | "setRules" | "resetRules" | "setPointing" | "resetPointing" | "discard" | "restoreDraft" | "forgetDraft"
>;

const lacks = (what: string): Promise<IoWriteResult> => Promise.resolve(refused("unsupported", `This keyboard has no ${what}`));

export function draftIo(context: IoContext): DraftIo {
  const { getState, dispatch, cols, features } = context;
  const edit = (actions: Parameters<typeof judgedEdit>[1]) => judgedEdit(context, actions);
  const set = (...values: Array<{ item: SyncItem; value: unknown }>): ReturnType<typeof edit> => edit([{ type: "wantSet", values } satisfies WorkbenchAction]);
  const base = (item: SyncItem) => ({ item, value: structuredClone(valueAt(getState().base, item)) });
  return {
    beginStroke() {
      dispatch({ type: "historyStroke", open: true });
    },
    endStroke() {
      dispatch({ type: "historyStroke", open: false });
    },
    paintLights(layer, paint, erase = []) {
      if (!features.scenesSupported) return lacks("layer lighting");
      if (paint.length === 0 && erase.length === 0) return edit([]);
      return edit(() => [{ type: "wantSet", values: [paintEdit(getState(), layer, paint, erase)] }]);
    },
    setLayerLights(layer, cells) {
      if (!features.scenesSupported) return lacks("layer lighting");
      return set(layerLightsEdit(layer, Object.fromEntries(cells.map((cell) => [cell.led_id, cell]))));
    },
    setRules(cells) {
      if (!features.conditionalScenesSupported) return lacks("lighting rules");
      return set({ item: { kind: "rules" }, value: [...cells] });
    },
    resetRules() {
      return edit(() => [{ type: "wantSet", values: [base({ kind: "rules" })] }]);
    },
    setPointing(config) {
      if (!features.pointingSupported) return lacks("pointing device");
      return set({ item: { kind: "pointing" }, value: normalizePointingConfig(config) });
    },
    resetPointing() {
      return edit(() => [{ type: "wantSet", values: [base({ kind: "pointing" })] }]);
    },
    discard(group) {
      if (group) return edit(() => [{ type: "wantSet", values: discardValues(getState(), group) }]);
      // All of it: back to what the keyboard holds, which no edit made here can
      // break. Judging it would stop the way out of a draft that fixed a broken keyboard.
      return judgedEdit(context, [{ type: "batchDiscard" }], { judged: false });
    },
    restoreDraft(kept) {
      return edit(() => [{ type: "draftRestore", patch: keptPatch(kept, getState().base, cols) }]);
    },
    forgetDraft(kept) {
      // The notes were kept as that draft left them: they go back to the keyboard's layers.
      const { base, notes } = getState();
      const drafted = applyPatch(base, keptPatch(kept, base, cols), "after");
      const order = orderTakingBack(drafted, base);
      // Not an Undo step: there is nothing to go back to.
      if (order) dispatch({ type: "notesLoaded", notes: notesFollowing(notes, order) });
    },
  };
}
