// Which touchpad's window is open (TouchpadWindow.tsx): a pointing device by
// its id, or an add-on module the firmware does not drive by its place id
// (ADR 0081). Opened by clicking a pad on the canvas or Configure in the side
// panel's list, closed by its ×, Escape or a click beside it. Ends with the
// workbench (ADR 0024).

import { createWorkbenchStore, useWorkbenchStore } from "../workbench-store";

const open = createWorkbenchStore<number | string | null>(null);

/** A device id, or an add-on place id. */
export function openTouchpad(pad: number | string): void {
  open.set(pad);
}

export function closeTouchpad(): void {
  open.set(null);
}

/** The device id or add-on place id whose window is open, or null. */
export function useOpenTouchpad(): number | string | null {
  return useWorkbenchStore(open);
}
