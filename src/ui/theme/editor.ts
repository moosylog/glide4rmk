// The theme editor's draft and its Undo (todo 34): a theme being made, and the
// steps back through it. Pure; the screen is ThemeEditor.tsx.

import { MAIN_NAMES, type CustomTheme } from "./custom";
import { tokensOf, type Main, type Scheme, type ThemeDef } from "./themes";

export type ThemeDraft = Omit<CustomTheme, "id">;

/** Steps of a draft. Edits of one field in a row (dragging a colour) are one step. */
export interface DraftHistory {
  present: ThemeDraft;
  past: readonly ThemeDraft[];
  future: readonly ThemeDraft[];
  /** The field the last edit changed; the same field again joins that step. */
  last: string | null;
}

export const startDraft = (from: ThemeDraft): DraftHistory => ({ present: from, past: [], future: [], last: null });

export function editDraft(history: DraftHistory, field: "name" | "scheme" | keyof Main, value: string): DraftHistory {
  const next: ThemeDraft =
    field === "name" ? { ...history.present, name: value }
    : field === "scheme" ? { ...history.present, scheme: value as Scheme }
    : { ...history.present, main: { ...history.present.main, [field]: value } };
  if (next.name === history.present.name && next.scheme === history.present.scheme && sameColours(next.main, history.present.main)) return history;
  const joins = history.last === field;
  return { present: next, past: joins ? history.past : [...history.past, history.present], future: [], last: field };
}

export const canUndo = (history: DraftHistory): boolean => history.past.length > 0;
export const canRedo = (history: DraftHistory): boolean => history.future.length > 0;

export function undoDraft(history: DraftHistory): DraftHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return { present: previous, past: history.past.slice(0, -1), future: [history.present, ...history.future], last: null };
}

export function redoDraft(history: DraftHistory): DraftHistory {
  const [next, ...rest] = history.future;
  if (!next) return history;
  return { present: next, past: [...history.past, history.present], future: rest, last: null };
}

const sameColours = (a: Main, b: Main) => MAIN_NAMES.every((name) => a[name] === b[name]);

/** What the draft looks like as a theme, for its tokens, picture and warnings. */
export const draftDef = (draft: ThemeDraft): ThemeDef => ({ name: draft.name, scheme: draft.scheme, main: draft.main });
export const draftTokens = (draft: ThemeDraft) => tokensOf(draftDef(draft));

/** A draft to start from: a copy of a theme, as its own. */
export const copyOf = (theme: ThemeDef, name = `${theme.name} copy`): ThemeDraft => ({ name, scheme: theme.scheme, main: { ...theme.main } });
