// The history's shape (ADR 0018; the rules are in draft/history.ts).

import type { PatchEntry } from "../sync";
import type { LayoutNotes } from "../config/layout-notes";

/** The layout notes before and after a commit that changed them. */
export interface NotesChange {
  before: LayoutNotes;
  after: LayoutNotes;
}

/** One commit: its items with their value before and after, and the notes when it changed them. */
export interface HistoryStep {
  changes: readonly PatchEntry[];
  notes?: NotesChange;
}

export interface History {
  past: HistoryStep[];
  future: HistoryStep[];
  /** A Paint stroke is open: "open" until its first step, then "joined". */
  stroke: "none" | "open" | "joined";
}
