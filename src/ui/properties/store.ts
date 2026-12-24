// Whether Properties is open, and on which tab: one small store, so the
// top bar's button and links elsewhere (Combos' "set in Properties → Timings")
// open the same window. It ends with the workbench (ui/shared/workbench-store.ts).

import { useEffect } from "react";
import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";
import { askConfirm } from "../shared/messages/store";
import { getWording, termFor } from "../shared/terms";

import type { PropertiesTab } from "../../workbench/properties-tabs";

export type { PropertiesTab };

const shown = createWorkbenchStore<PropertiesTab | null>(null);

export function openProperties(tab: PropertiesTab = "details"): void {
  shown.set(tab);
}

export function closeProperties(): void {
  shown.set(null);
}

/** The open tab, or null while the window is closed. */
export function usePropertiesTab(): PropertiesTab | null {
  return useWorkbenchStore(shown);
}

/** How many things under way keep the window open: a key test, an install, a reset. */
const holds = createWorkbenchStore(0);

/** While `active`, Esc and a click outside leave the window open (its close button still works). */
export function useHoldOpen(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    holds.set(holds.get() + 1);
    return () => holds.set(Math.max(0, holds.get() - 1));
  }, [active]);
}

/** Esc or a click outside the window. */
export function dismissProperties(): void {
  if (holds.get() === 0) void leaveProperties(null);
}

/** Whether the Timings tab holds timings not yet saved. */
const unsavedTimings = createWorkbenchStore(false);
let saveTimings: (() => Promise<boolean>) | null = null;

/** The timings tab says what it holds while it is open; null when it closes. */
export function holdTimings(unsaved: boolean, save: () => Promise<boolean>): () => void {
  unsavedTimings.set(unsaved);
  saveTimings = save;
  return () => {
    unsavedTimings.set(false);
    saveTimings = null;
  };
}

export function useUnsavedTimings(): boolean {
  return useWorkbenchStore(unsavedTimings);
}

/** Moves the window to a tab (null closes it); with unsaved timings it asks first. */
export async function leaveProperties(next: PropertiesTab | null): Promise<void> {
  const go = () => (next === null ? closeProperties() : openProperties(next));
  if (!unsavedTimings.get() || next === shown.get()) return go();
  const save = saveTimings;
  const discard = await askConfirm({
    title: "Leave with unsaved timings?",
    body: "The timings you changed have not been saved to the keyboard.",
    confirmLabel: "Discard",
    cancelLabel: termFor("button.keepEditing", getWording()),
    danger: true,
    alternate: save ? { label: "Save timings", run: () => void save().then((ok) => ok && go()) } : undefined,
  });
  if (discard) go();
}
