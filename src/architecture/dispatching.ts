// A screen dispatches only `view`: what it shows (the section and layer on show,
// the selection, the zone hover). Everything else (an edit, Undo, Draft or Live,
// a read, progress, an error, try-out lights, what the keyboard reported) goes
// through `io` (ADR 0017), which decides what Guard, the draft and the write path
// say; a screen that dispatches it itself skips all of that. This guard finds
// those dispatches in src/ui, and the baseline is empty.
//
// Counted in a screen:
//  - an action literal of any type but a view one (`{ type: "wantSet", … }`),
//    wherever it is built; and
//  - `dispatch(x)` with an action the screen did not spell out, which may be
//    one built elsewhere.
//
// Pure: it works on file text, so the rule can be tested without a file system.

import type { WorkbenchAction } from "../model/workbench-state";
import type { Violation } from "./boundaries";
import { isProbeChecked } from "./probing";

/** Which part of the state an action changes: the screen's `view`, or the rest, which only `io` dispatches. */
const OWNER: Record<WorkbenchAction["type"], "view" | "io"> = {
  show: "view", select: "view", selectKeys: "view", hoverLeds: "view",
  // Edits: what you want, set back, or put back.
  wantSet: "io", commit: "io", notesSet: "io", notesLoaded: "io", batchDiscard: "io", draftRestore: "io", historyTravel: "io", historyStroke: "io",
  // The link and what the keyboard said.
  linkMode: "io", read: "io", reported: "io", busy: "io",
  tryOutSet: "io", tryOutSent: "io", tryOutCleared: "io", tryOutFailed: "io",
};

const typesOf = (owner: "view" | "io") => (Object.keys(OWNER) as Array<WorkbenchAction["type"]>).filter((type) => OWNER[type] === owner);

/** The action types a screen may dispatch. */
export const VIEW_ACTIONS = typesOf("view");

/** The action types only `io` dispatches. */
export const IO_ACTIONS = typesOf("io");

export const DISPATCH_RULE = "ui-never-dispatches-edits";

export const DISPATCH_WHY =
  "A screen dispatches only `view` (show, select, selectKeys, hoverLeds); change the layout, Draft or Live, or what a keyboard reported through io (useWorkbench().io).";

const EDIT_LITERAL = new RegExp(`\\btype\\s*:\\s*["'](${[...IO_ACTIONS].join("|")})["']`, "g");
// `dispatch(` followed by anything but an object literal.
const OPAQUE_DISPATCH = /\bdispatch\s*\(\s*(?!\{)([\w$.]+)/g;

/** Whether the guard applies to a file: production code under src/ui, as for probing. */
export const isDispatchChecked = isProbeChecked;

function occurrences(source: string): string[] {
  const texts = [
    ...[...source.matchAll(EDIT_LITERAL)].map((m) => ({ index: m.index, text: m[1] })),
    ...[...source.matchAll(OPAQUE_DISPATCH)].map((m) => ({ index: m.index, text: `dispatch(${m[1]})` })),
  ]
    .sort((a, b) => a.index - b.index)
    .map((f) => f.text);
  const seen = new Map<string, number>();
  return texts.map((text) => {
    const n = (seen.get(text) ?? 0) + 1;
    seen.set(text, n);
    return `${text}#${n}`;
  });
}

/** Every dispatch of more than `view` in the given files (path to source text), sorted.
 *  Repeats in one file are numbered, so another one is a new entry. */
export function findEditDispatches(files: Record<string, string>): Violation[] {
  const found: Violation[] = [];
  for (const [from, source] of Object.entries(files)) {
    if (!isDispatchChecked(from)) continue;
    for (const to of occurrences(source)) found.push({ rule: DISPATCH_RULE, from, to });
  }
  return found.sort((a, b) => `${a.from} ${a.to}`.localeCompare(`${b.from} ${b.to}`));
}

/** The action types a reducer source's `COMMITS` set names, to keep EDIT_ACTIONS in step with it. */
export function committedTypes(reducerSource: string): string[] {
  const set = /const COMMITS = new Set<[^>]*>\(\[([^\]]*)\]\)/.exec(reducerSource);
  return set ? [...set[1].matchAll(/["'](\w+)["']/g)].map((m) => m[1]) : [];
}
