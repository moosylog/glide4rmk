// What a workbench keeps for its keyboard beyond the session: the
// draft, so closing the page or losing the link loses nothing and it is
// offered back next time (ADR 0010), and the layout notes the keyboard does
// not store: the behaviors' names (ADR 0020), the add-on modules (ADR 0028)
// the marked key groups (ADR 0057) and the keys' decorations (ADR 0094). The caller gives the storage (the
// screens' is ui/shared/settings.ts, `browserStorage`), by keyboard serial; without
// one nothing is kept. A layout file opened without a keyboard brings its own
// notes, whoever opens it.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { LAYOUT_NOTES, NOTE_NAMES, type LayoutNotes, type NoteName } from "../config/layout-notes";
import { draftSnapshot, parseStoredDraft, type KeptDraft } from "./draft/changes";
import { later } from "./later";

/** What is kept per keyboard: the draft and each layout note. */
export type KeptKind = "draft" | NoteName;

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

/** The notes a workbench opens with: a file's own, or those kept for the keyboard. */
export function notesOnOpen(bundle: ConnectedBundle, storage?: WorkbenchStorage): Partial<LayoutNotes> {
  const serial = bundle.info.serial_number;
  const read = <K extends NoteName>(name: K, text: string | null) => LAYOUT_NOTES[name].read(text);
  if (bundle.session.kind === "offline") {
    const file = bundle.workspace;
    // A note the file cannot hold, or does not say, is empty.
    return Object.fromEntries(
      NOTE_NAMES.map((name) => [name, (file?.sourceText ? LAYOUT_NOTES[name].fromFile(file.sourceText, file.format) : undefined) ?? read(name, null)]),
    );
  }
  return storage ? Object.fromEntries(NOTE_NAMES.map((name) => [name, read(name, storage.read(name, serial))])) : {};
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
          const write = <K extends NoteName>(name: K) => storage.write(name, serial, LAYOUT_NOTES[name].write(notes[name]));
          changed.forEach(write);
        });
      }
      seen = { base: now.base, want: now.want, basedOn: now.basedOn, notes: now.notes };
    },
  };
}
