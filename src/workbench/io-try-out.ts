// The io's try-out lights: the keyboard's overlay, shown at once and never
// stored (the firmware keeps it in memory only), so they stay out of the
// draft, the wanted image and the history. A change waits a moment for more,
// then the overlay is replaced whole: a Paint stroke is one write.

import { refused } from "./io-result";
import { overlaysEqual } from "../model/lighting/compare";
import { fitTryOut, keptCells } from "../model/lighting/try-out";
import { errorMessage } from "../session/errors";
import { applyOperation } from "./apply";
import type { IoContext, IoWriteResult, WorkbenchIo } from "./io";
import { tryOutOf } from "../model/link-state";

/** How long a try-out change waits for more before it is sent. */
export const TRY_OUT_PAUSE_MS = 200;

type TryOutIo = Pick<WorkbenchIo, "tryOut" | "clearTryOut" | "keepTryOut">;

export function tryOutIo(context: IoContext): TryOutIo {
  const { session, getState, dispatch } = context;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let sending = false;

  const waiting = () => !overlaysEqual(tryOutOf(getState()), getState().reports.lighting.overlay);
  const cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const schedule = () => {
    cancel();
    timer = setTimeout(() => void send(), TRY_OUT_PAUSE_MS);
  };
  const failed = (err: unknown): IoWriteResult => {
    const message = errorMessage(err);
    dispatch({ type: "tryOutFailed", error: message });
    return refused("failed", message);
  };

  // One write at a time; what changed meanwhile goes after it.
  async function send() {
    timer = null;
    if (sending || !waiting()) return;
    sending = true;
    const cells = Object.values(tryOutOf(getState()));
    try {
      dispatch({ type: "tryOutSent", state: await session.lighting.replaceOverlay(cells), cells });
      sending = false;
      if (waiting()) schedule();
    } catch (err) {
      sending = false;
      failed(err);
    }
  }

  async function clear(): Promise<IoWriteResult> {
    cancel();
    try {
      dispatch({ type: "tryOutCleared", state: await session.lighting.clearOverlay() });
      // Try-out lights are only ever on the keyboard (never stored).
      return { ok: true, went: "keyboard" };
    } catch (err) {
      return failed(err);
    }
  }

  return {
    tryOut(cells, erase) {
      const fit = fitTryOut(tryOutOf(getState()), cells, erase, context.features.tryOutCapacity);
      dispatch({ type: "tryOutSet", cells: fit.cells, erase });
      schedule();
      return fit.leftOut;
    },
    clearTryOut: clear,
    async keepTryOut(layer) {
      const cells = keptCells(tryOutOf(getState()));
      if (cells.length === 0) return refused("nothing", "No try-out lights to keep");
      const kept = await applyOperation(context, "set_key_effects", { layer, cells });
      if (!kept.ok) return kept;
      const cleared = await clear();
      return cleared.ok ? kept : cleared;
    },
  };
}
