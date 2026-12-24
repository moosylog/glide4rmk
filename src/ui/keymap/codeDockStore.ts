// Whether the read-only code dock beside the canvas is open. Ends with the
// workbench (ui/shared/workbench-store.ts, ADR 0024).

import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

const open = createWorkbenchStore(false);

export function toggleCodeDock(): boolean {
  const next = !open.get();
  open.set(next);
  return next;
}

export function closeCodeDock(): void {
  open.set(false);
}

export function useCodeDockOpen(): boolean {
  return useWorkbenchStore(open);
}
