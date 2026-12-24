// Whether "What do you want to do?" is open (WhatYouWantWindow.tsx), and what
// was typed: the top bar's button opens it; a pick, ×, Escape or a click
// beside it closes it. Ends with the workbench (ADR 0024).

import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

const open = createWorkbenchStore(false);
const typed = createWorkbenchStore("");

export function openWhatYouWant(): void {
  open.set(true);
}

export function closeWhatYouWant(): void {
  open.set(false);
}

export function useWhatYouWantOpen(): boolean {
  return useWorkbenchStore(open);
}

/** What was typed, kept while the workbench is open, as GLIDE keeps it. */
export function useWhatYouTyped(): [string, (text: string) => void] {
  return [useWorkbenchStore(typed), (text) => typed.set(text)];
}
