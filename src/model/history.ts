// What a layout keeps beside its keys, and the keyboard shortcuts for Undo and
// Redo. The history's own shape is workbench/history-types.ts (ADR 0018).

import type { BehaviorLabels } from "./behavior-labels";
import type { MarkedKeyGroups } from "./boards/marked-groups";
import type { Decorations } from "./decorations";

/** What a layout keeps that the keyboard does not: its behavior labels
 *  (ADR 0020), the add-on modules it turns on (ADR 0028), the key groups
 *  the person marked (ADR 0057) and the keys' decorations (ADR 0094). */
export interface LayoutNotes {
  labels: BehaviorLabels;
  modules: readonly string[];
  keyGroups: MarkedKeyGroups;
  decorations: Decorations;
}

export type HistoryShortcut = "undo" | "redo";

interface HistoryKeyboardEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  target: EventTarget | null;
}

function isTextEntryTarget(target: EventTarget | null): boolean {
  const candidate = target as {
    closest?: (selectors: string) => unknown;
  } | null;
  return Boolean(
    candidate?.closest?.(
      'input, textarea, select, [role="textbox"], [contenteditable]:not([contenteditable="false"])',
    ),
  );
}

export function historyShortcut(event: HistoryKeyboardEvent): HistoryShortcut | null {
  if (
    event.defaultPrevented ||
    (!event.ctrlKey && !event.metaKey) ||
    event.altKey ||
    isTextEntryTarget(event.target)
  ) {
    return null;
  }
  const key = event.key.toLowerCase();
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y" && !event.shiftKey) return "redo";
  return null;
}
