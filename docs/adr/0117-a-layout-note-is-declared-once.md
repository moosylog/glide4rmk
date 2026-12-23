# 0117. A layout note is declared once

**Status:** Accepted

## Context

A layout keeps notes the keyboard does not store (behavior labels, add-on modules, marked key groups, key decorations). A new one took edits in about ten places: its type, the empty workbench, the reducer, the browser's storage and its keys, Open, Save and an `io` method.

## Decision

`config/layout-notes.ts` declares each note: its field in `LayoutNotes` and its entry in `LAYOUT_NOTES` (browser key, empty value, text form, how a file holds it, and, for a note kept per key, how it follows its layers). Everything that carries notes goes through the entries, and `io.setNotes` sets any of them. It sits in `config/` because reading and writing files is half of an entry.

## Consequences

- A new note is its type, readers and writers, and one entry; the screen that edits it calls `io.setNotes`.
- A note that must be fitted to the layout it lands on (labels lose empty slots) is still handled where the layout changes (`workbench/labels.ts`).
- The browser keys did not change.

## Kept true by

`src/config/layout-notes.test.ts`, `src/workbench/keeping.test.ts`
