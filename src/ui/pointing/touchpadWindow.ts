// Which touchpad's window is open (TouchpadWindow.tsx): a pointing device by
// its id. Opened by clicking a pad on the canvas or Configure in the side
// panel's list, closed by its ×, Escape or a click beside it. Ends with the
// workbench (ADR 0024).

import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

const open = createWorkbenchStore<number | null>(null);

export function openTouchpad(deviceId: number): void {
  open.set(deviceId);
}

export function closeTouchpad(): void {
  open.set(null);
}

/** The device id whose window is open, or null. */
export function useOpenTouchpad(): number | null {
  return useWorkbenchStore(open);
}
