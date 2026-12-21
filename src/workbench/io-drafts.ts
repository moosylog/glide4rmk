// The io's edits to what you want that are not operations: Paint and erase
// (a stroke of them is one Undo step, `beginStroke` to `endStroke`),
// the condition rules and pointing being edited, and putting the draft back or
// dropping it. They change what you want only; in Draft, Send writes them, in
// Live the draft's own send does (ADR 0010, 0022). Each goes the one way every
// edit goes (`judgedEdit`): refused while Send runs, judged by Guard, then made
// (dropping the whole draft is refused while Send runs, but not judged).
// An edit for a surface the keyboard lacks (lighting, rules, pointing) is
// refused, so a screen on a board without it cannot put one in the draft.

import { discardValues, keptPatch, layerLightingActions } from "./draft/changes";
import type { IoContext, IoWriteResult, WorkbenchIo } from "./io";
import { refused } from "./io-result";
import { judgedEdit } from "./guard-io";

type DraftIo = Pick<
  WorkbenchIo,
  "beginStroke" | "endStroke" | "paintLights" | "setLayerLights" | "setRules" | "resetRules" | "setPointing" | "resetPointing" | "discard" | "restoreDraft"
>;

const lacks = (what: string): Promise<IoWriteResult> => Promise.resolve(refused("unsupported", `This keyboard has no ${what}`));

export function draftIo(context: IoContext): DraftIo {
  const { getState, dispatch, cols, features } = context;
  const edit = (...actions: Parameters<typeof judgedEdit>[1]) => judgedEdit(context, actions);
  return {
    beginStroke() {
      dispatch({ type: "historyStroke", open: true });
    },
    endStroke() {
      dispatch({ type: "historyStroke", open: false });
    },
    paintLights(layer, paint, erase = []) {
      if (!features.scenesSupported) return lacks("layer lighting");
      return edit(
        ...(paint.length ? [{ type: "paint" as const, cells: [...paint], layer }] : []),
        ...(erase.length ? [{ type: "erase" as const, ledIds: [...erase], layer }] : []),
      );
    },
    setLayerLights(layer, cells) {
      if (!features.scenesSupported) return lacks("layer lighting");
      return edit(...layerLightingActions(getState(), layer, cells));
    },
    setRules(cells) {
      if (!features.conditionalScenesSupported) return lacks("lighting rules");
      return edit({ type: "conditionalDraft", cells: [...cells] });
    },
    resetRules() {
      return edit({ type: "conditionalDraftReset" });
    },
    setPointing(config) {
      if (!features.pointingSupported) return lacks("pointing device");
      return edit({ type: "pointingDraftSet", config });
    },
    resetPointing() {
      return edit({ type: "pointingDraftReset" });
    },
    discard(group) {
      if (group) return edit({ type: "wantSet", values: discardValues(getState(), group) });
      // All of it: back to what the keyboard holds, which no edit made here can
      // break. Judging it would stop the way out of a draft that fixed a broken keyboard.
      return judgedEdit(context, [{ type: "batchDiscard" }], { judged: false });
    },
    restoreDraft(kept) {
      return edit({ type: "draftRestore", patch: keptPatch(kept, getState().base, cols) });
    },
  };
}
