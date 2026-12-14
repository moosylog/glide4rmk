// The io's keys and encoders: one key drafted (Draft) or committed and sent at
// once through Send's path (Live), Send, Undo and Redo, encoders.

import type { KeyAction } from "../vendor/rynk-wasm/rynk_wasm";
import { sendStaged } from "./draft/send";
import { canTravel } from "./draft/selectors";
import { draftGroups, draftSize } from "./draft/changes";
import { applyOperation, commitValues } from "./apply";
import { judgeSend, judgeTravel, judgeValues } from "./guard-io";
import type { IoContext, IoWriteResult, WorkbenchIo } from "./io";
import { busyOf } from "../model/busy-state";

type KeyIo = Pick<WorkbenchIo, "setKey" | "writeKeys" | "travel" | "applyBatch" | "loadEncoder" | "setEncoder">;

export function keyIo(context: IoContext): KeyIo {
  const { session, getState, dispatch, cols, features } = context;
  // A send waits for an RGB Apply still being written, so the two never write the same item.
  const send = async (options?: Parameters<WorkbenchIo["applyBatch"]>[0]) => {
    await context.realtime.settled();
    return sendStaged({ session, getState, dispatch, features }, options);
  };

  const setKey = async (layer: number, row: number, col: number, action: KeyAction): Promise<IoWriteResult> => {
    const values = [{ item: { kind: "key" as const, layer, offset: row * cols + col }, value: action }];
    // Live: one commit through Send's path, judged by Guard (todo 2, 69).
    if (!getState().batchMode) return commitValues(context, values);
    const pass = await judgeValues(context, values);
    if (!pass.ok) return pass;
    if (busyOf(getState()).batchBusy) return { ok: false, message: "Batch apply is in progress" };
    dispatch({ type: "keyStage", layer, row, col, action });
    return { ok: true };
  };

  return {
    setKey,
    writeKeys(edits) {
      return applyOperation(context, "set_keys", { keys: edits });
    },
    async travel(direction) {
      if (!canTravel(getState(), direction)) {
        return { ok: false, message: `Nothing to ${direction} now` };
      }
      // Undo and Redo are edits like any other: what they would make is judged.
      const pass = await judgeTravel(context, direction);
      if (!pass.ok) return pass;
      const state = getState();
      if (!canTravel(state, direction)) return { ok: false, message: `Nothing to ${direction} now` };
      const { changes } = (direction === "undo" ? state.history.past : state.history.future).at(-1)!;
      dispatch({ type: "historyTravel", direction });
      // Live: the keyboard follows through the one write path (ADR 0018).
      if (!state.batchMode) return send({ settingNow: changes.map(({ item }) => item) });
      // Draft: RGB settings the step changed go to the keyboard at once (ADR 0019).
      if (context.realtime.enabled()) context.realtime.schedule();
      return { ok: true };
    },
    async applyBatch(options) {
      const pass = await judgeSend(context);
      if (!pass.ok) return pass;
      // Asks before overwriting what the keyboard changed, when the caller can ask (the screen).
      const confirm = context.confirmOverwrite;
      const sent = await send(confirm ? { confirmOverwrite: (items) => confirm(items, getState()), ...options } : options);
      const waiting = draftSize(draftGroups(getState()));
      return waiting > 0 ? { ...sent, waiting } : sent;
    },
    loadEncoder(layer, id) {
      session.keymap.getEncoder(id, layer).then(
        (action) => dispatch({ type: "encoderLoaded", layer, id, action }),
        () => {},
      );
    },
    // An encoder can turn a layer on, so it is judged too.
    async setEncoder(layer, id, action) {
      const values = [{ item: { kind: "encoder" as const, layer, id }, value: action }];
      if (!getState().batchMode) return commitValues(context, values);
      const pass = await judgeValues(context, values);
      if (!pass.ok) return pass;
      if (busyOf(getState()).batchBusy) return { ok: false, message: "Batch apply is in progress" };
      dispatch({ type: "encoderStage", layer, id, action });
      return { ok: true };
    },
  };
}
