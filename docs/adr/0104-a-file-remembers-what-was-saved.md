# 0104. A file asks before unsaved changes are lost

**Status:** Accepted

## Context

A change to an opened file was dropped without a word by Close, a reload or a closed tab: only a connected keyboard's draft was kept and asked about (ADR 0010).

## Decision

- **Without a keyboard, the workbench remembers what the last saved file holds**: the layout, its notes and its name, as opened and then as each Save wrote it (`ui/useUnsaved.ts`). The file has unsaved changes while any of them differs by value, so undoing back to the saved layout ends the question.
- **Close asks first** (Keep editing, Close without saving), and so does Open over it (ADR 0047). A reload or closed tab gets the browser's own question.
- A print, a picture and the file for the other board are not a save.

## Alternatives

- Keep an offline draft in the browser: more state to restore and explain.
- Ask whenever the history has a step: it would ask after a Save and after a full Undo.

## Kept true by

`src/ui/unsaved-close.click.test.tsx`
The same mark drives the canvas: a key or encoder that differs from the saved file wears the drafted outline.

