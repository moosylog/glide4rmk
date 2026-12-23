// The layout's notes (model/history.ts, `LayoutNotes`): what a layout keeps that
// the keyboard does not. Commits, imports, loads and the history carry them as
// one value, and so does the state (`state.notes`, todo 74 S2): a new note is a
// field of `LayoutNotes` and a line in `withNotes`.

import type { LayoutNotes } from "../model/history";
import type { WorkbenchState } from "./state";
import { sameValue } from "../model/deep-equal";

export const notesOf = (state: WorkbenchState): LayoutNotes => state.notes;

/** The state with the notes given; the rest kept. */
export function withNotes(state: WorkbenchState, notes: Partial<LayoutNotes>): WorkbenchState {
  const now = state.notes;
  return {
    ...state,
    notes: {
      labels: notes.labels ?? now.labels,
      modules: notes.modules ? [...notes.modules] : now.modules,
      keyGroups: notes.keyGroups ?? now.keyGroups,
      decorations: notes.decorations ?? now.decorations,
    },
  };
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
