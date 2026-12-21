// The io's settings: combo, morse and fork slots, macros, behavior and
// pointing. (A profile's hold-trigger keys are an operation's, ADR 0020.) In Draft each changes what
// you want (ADR 0018); in Live each is one commit sent at once through Send's
// path.

import { destinationOf, refused, SENDING } from "./io-result";
import { errorMessage } from "../session/errors";
import { commitValues } from "./apply";
import { judgeValues } from "./guard-io";
import type { IoContext, WorkbenchIo } from "./io";
import { busyOf, finished, started } from "../model/busy-state";
import { inDraft } from "../model/link-state";
import { pointingReloaded } from "./pointing-reload";

type SettingsIo = Pick<
  WorkbenchIo,
  | "setSlot"
  | "setBehavior"
  | "reloadPointingConfig"
>;

export function settingsIo(context: IoContext): SettingsIo {
  const { session, getState, dispatch, draft } = context;

  return {
    async setSlot(kind, index, value) {
      const values = [{ item: { kind: "slot" as const, table: kind, index }, value }];
      if (!inDraft(getState())) return commitValues(context, values);
      // A morse, combo or fork slot can turn a layer on, so it is judged too.
      const pass = await judgeValues(context, values);
      if (!pass.ok) return pass;
      if (busyOf(getState()).batchBusy) return SENDING;
      dispatch({ type: "wantSet", values });
      return { ok: true, went: destinationOf(session.kind === "offline", true) };
    },
    setBehavior(config) {
      const values = [{ item: { kind: "behavior" as const }, value: config }];
      return draft(values) ?? commitValues(context, values);
    },
    async reloadPointingConfig() {
      if (busyOf(getState()).pointingBusy) {
        return refused("busy", "a pointing write is already running");
      }
      dispatch({ type: "busy", busy: started("pointing") });
      try {
        const config = await session.pointing.get();
        for (const action of pointingReloaded(getState(), config)) dispatch(action);
        return { ok: true };
      } catch (error) {
        const message = errorMessage(error);
        dispatch({ type: "busy", busy: finished("pointing", message) });
        return refused("failed", message);
      }
    },
  };
}
