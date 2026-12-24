// Whether the Flows window is open, and where it opens: the top bar's button
// at its start, a pointer elsewhere (the Status tab) at one category,
// "What do you want to do?" at one Flow. All end with the workbench
// (ui/shared/workbench-store.ts).

import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

const open = createWorkbenchStore(false);
const startAt = createWorkbenchStore<string | null>(null);
const startFlow = createWorkbenchStore<string | null>(null);

export function openFlows(category: string | null = null): void {
  startAt.set(category);
  startFlow.set(null);
  open.set(true);
}

/** Opens the window at one Flow, by its uid. */
export function openFlow(uid: string): void {
  startAt.set(null);
  startFlow.set(uid);
  open.set(true);
}

export function closeFlows(): void {
  open.set(false);
}

export function useFlowsOpen(): boolean {
  return useWorkbenchStore(open);
}

/** The category the window opens at; null for its start. */
export function flowsStartCategory(): string | null {
  return startAt.get();
}

/** The Flow the window opens at; null for none. */
export function flowsStartFlow(): string | null {
  return startFlow.get();
}
