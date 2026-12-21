// What a workbench keeps for its keyboard beyond the session: the
// draft, so closing the page or losing the link loses nothing and it is
// offered back next time (ADR 0010), and the layout notes the keyboard does
// not store: the behaviors' names (ADR 0020), the add-on modules (ADR 0028)
// the marked key groups (ADR 0057) and the keys' decorations (ADR 0094). The caller gives the storage (the
// screens' is ui/settings.ts, `browserStorage`), by keyboard serial; without
// one nothing is kept. A layout file opened without a keyboard brings its own
// notes, whoever opens it.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import type { LayoutNotes } from "../model/history";
import { labelsFromText, labelsToText } from "../model/behavior-labels";
import { readModules, writeModules } from "../model/boards/add-ons";
import { readMarkedGroups, writeMarkedGroups } from "../model/boards/marked-groups";
import { readDecorations, writeDecorations } from "../model/decorations";
import { labelsFromToml } from "../config/behavior-labels";
import { modulesFromFile } from "../config/add-ons";
import { keyGroupsFromFile } from "../config/key-groups";
import { decorationsFromFile } from "../config/decorations";
import { draftSnapshot, parseStoredDraft, type KeptDraft } from "./draft/changes";
import { later } from "./later";

/** What is kept per keyboard. */
export type KeptKind = "draft" | "behaviorLabels" | "layoutModules" | "layoutKeyGroups" | "layoutDecorations";

/** Where a workbench keeps things for a keyboard, by its serial; never throws. */
export interface WorkbenchStorage {
  read(kind: KeptKind, serial: string): string | null;
  write(kind: KeptKind, serial: string, value: string): void;
}

export interface WorkbenchKeeping {
  /** A draft kept from an earlier visit with this keyboard, offered back
   *  until settled; null when there is none. */
  earlier(): KeptDraft | null;
  /** The offer is settled (restored or forgotten): the draft is kept again from its next change. */
  settleEarlier(): void;
  /** Saves at once what waits to be saved (the page or the workbench going away). */
  flush(): void;
}

/** How long after a change the draft and the notes are saved. */
const KEEP_AFTER_MS = 400;

/** One note: its kind of storage, how a file and the storage give it, and how it is written. */
const NOTES = {
  labels: { kind: "behaviorLabels", fromFile: (text: string, format: string) => (format === "toml" ? labelsFromToml(text) : undefined), read: labelsFromText, write: labelsToText },
  modules: { kind: "layoutModules", fromFile: modulesFromFile, read: readModules, write: writeModules },
  keyGroups: { kind: "layoutKeyGroups", fromFile: keyGroupsFromFile, read: readMarkedGroups, write: writeMarkedGroups },
  decorations: { kind: "layoutDecorations", fromFile: decorationsFromFile, read: readDecorations, write: writeDecorations },
} as const satisfies { [K in keyof LayoutNotes]: unknown };

type NoteName = keyof typeof NOTES;
const NOTE_NAMES = Object.keys(NOTES) as NoteName[];

/** The notes a workbench opens with: a file's own, or those kept for the keyboard. */
export function notesOnOpen(bundle: ConnectedBundle, storage?: WorkbenchStorage): Partial<LayoutNotes> {
  const serial = bundle.info.serial_number;
  const notes: Record<string, unknown> = {};
  if (bundle.session.kind === "offline") {
    const file = bundle.workspace;
    for (const name of NOTE_NAMES) {
      const fromFile = file?.sourceText ? NOTES[name].fromFile(file.sourceText, file.format) : undefined;
      // A file without labels keeps none; one without modules or groups has the defaults.
      if (fromFile !== undefined) notes[name] = fromFile;
      else if (name !== "labels") notes[name] = NOTES[name].read(null);
    }
  } else if (storage) {
    for (const name of NOTE_NAMES) notes[name] = NOTES[name].read(storage.read(NOTES[name].kind, serial));
  }
  return notes as Partial<LayoutNotes>;
}

/** Keeps a connected keyboard's draft and notes in `storage`, a moment after each change. */
export function keepWorkbench(
  bundle: ConnectedBundle,
  storage: WorkbenchStorage | undefined,
  state: () => WorkbenchState,
): WorkbenchKeeping & { changed(): void } {
  const serial = bundle.info.serial_number;
  if (!storage || bundle.session.kind === "offline") {
    return { earlier: () => null, settleEarlier() {}, flush() {}, changed() {} };
  }
  const kept = parseStoredDraft(storage.read("draft", serial));
  let earlier = kept && kept.size > 0 ? kept : null;
  const saveDraft = later(KEEP_AFTER_MS);
  const saveNotes = later(KEEP_AFTER_MS);
  let seen = { base: state().base, want: state().want, basedOn: state().basedOn, notes: state().notes };

  return {
    earlier: () => earlier,
    settleEarlier() {
      earlier = null;
    },
    flush() {
      saveDraft.flush();
      saveNotes.flush();
    },
    changed() {
      const now = state();
      if (now.base !== seen.base || now.want !== seen.want || now.basedOn !== seen.basedOn) {
        // While a draft from before is offered, this one is not kept over it.
        if (earlier) saveDraft.cancel();
        else {
          saveDraft.schedule(() => {
            const snapshot = draftSnapshot(state());
            storage.write("draft", serial, snapshot ? JSON.stringify(snapshot) : "");
          });
        }
      }
      if (now.notes !== seen.notes) {
        const before = seen.notes;
        const changed = NOTE_NAMES.filter((name) => now.notes[name] !== before[name]);
        saveNotes.schedule(() => {
          const notes = state().notes;
          for (const name of changed) storage.write(NOTES[name].kind, serial, NOTES[name].write(notes[name] as never));
        });
      }
      seen = { base: now.base, want: now.want, basedOn: now.basedOn, notes: now.notes };
    },
  };
}
