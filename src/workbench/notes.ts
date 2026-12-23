// The layout's notes in the open workbench (`state.notes`). Commits, imports,
// loads and the history carry them as one value. Which notes there are, and how
// each is kept and written to a file, is declared once in config/layout-notes.ts:
// a new note is made there, and nothing here or in what carries them changes.

import type { LayoutNotes } from "../config/layout-notes";
import { notesIn } from "../config/layout-notes";
import type { WorkbenchState } from "./state";
import { sameValue } from "../model/deep-equal";

export const notesOf = (state: WorkbenchState): LayoutNotes => state.notes;

/** The state with the notes given; the rest kept. */
export function withNotes(state: WorkbenchState, notes: Partial<LayoutNotes>): WorkbenchState {
  return { ...state, notes: { ...state.notes, ...notesIn(notes) } };
}

/** What puts a change's notes back when it could not be sent: each note it
 *  changed (`before` to `after`) that nothing changed again since. */
export function notesPutBack(before: LayoutNotes, after: LayoutNotes, now: LayoutNotes): Partial<LayoutNotes> {
  const keys = (Object.keys(before) as (keyof LayoutNotes)[]).filter((key) => !sameValue(before[key], after[key]) && sameValue(now[key], after[key]));
  return Object.fromEntries(keys.map((key) => [key, before[key]]));
}

/** Whether any of the notes given differs from what the state holds. */
export function notesChange(state: WorkbenchState, notes: Partial<LayoutNotes> | undefined): boolean {
  if (!notes) return false;
  const now = notesOf(state);
  return (Object.keys(notes) as (keyof LayoutNotes)[]).some((key) => notes[key] !== undefined && !sameValue(notes[key], now[key]));
}
