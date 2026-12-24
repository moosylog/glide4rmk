// Live matrix polling, shared by the live view's press overlay and the device
// tab's matrix tester. Both want the same thing: row-major indices of the keys
// currently held down, refreshed while the panel is on screen. A locked
// keyboard does not tell, which is not the same as no key being down.

import { useEffect, useRef, useState } from "react";
import { classifyError } from "../../session/errors";
import { useWorkbench } from "./state";

const MATRIX_POLL_MS = 100;

/** Decode RMK's row-padded matrix bitmap into row-major key indices. */
export function pressedMatrixIndices(bitmap: number[], rows: number, cols: number): number[] {
  const bytesPerRow = Math.ceil(cols / 8);
  const pressed: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const byte = bitmap[row * bytesPerRow + (col >> 3)] ?? 0;
      if ((byte & (1 << (col & 7))) !== 0) pressed.push(row * cols + col);
    }
  }
  return pressed;
}

/**
 * Poll `get_matrix_state` while `enabled`, returning row-major indices of the
 * pressed keys. A hidden tab is not worth a request every 100 ms, so polling
 * stops with the page and resumes when it comes back; the last known state is
 * retained across transient read failures and cleared when polling is turned
 * off. A locked keyboard is asked once: `locked` says so until the next start.
 */
export function useMatrixPoll(enabled: boolean, intervalMs = MATRIX_POLL_MS): { pressed: number[]; locked: boolean } {
  const { bundle } = useWorkbench();
  const { session } = bundle;
  const rows = bundle.caps.num_rows;
  const cols = bundle.caps.num_cols;
  const [pressed, setPressed] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const inflight = useRef(false);

  const [visible, setVisible] = useState(
    () => typeof document === "undefined" || document.visibilityState === "visible",
  );
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onChange = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setPressed([]);
      return;
    }
    if (!visible) return;
    setLocked(false);
    let cancelled = false;
    const poll = async () => {
      if (inflight.current) return;
      inflight.current = true;
      try {
        const matrix = await session.device.matrixState();
        if (!cancelled) setPressed(pressedMatrixIndices(matrix.pressed_bitmap, rows, cols));
      } catch (error) {
        // Legacy/transient read failure: retain the last matrix-derived state.
        if (cancelled || classifyError(error) !== "locked") return;
        clearInterval(timer);
        setLocked(true);
      } finally {
        inflight.current = false;
      }
    };
    const timer = setInterval(poll, intervalMs);
    void poll();
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, visible, session, rows, cols, intervalMs]);

  return { pressed, locked };
}
