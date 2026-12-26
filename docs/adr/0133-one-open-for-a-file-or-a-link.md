# 0133. One Open takes a file or a link

**Status:** Accepted

## Context

"My layout" is a file or a link, and each had its own button and its own error handling. A person should not have to know which takes which.

## Decision

- **One component** (`ui/OpenLayout.tsx`) takes a chosen file, a dropped file or a pasted link, on the start screen and behind the top bar's one Open / Import.
- **One function** (`config/layout-source.ts`) turns either into `{ name, text }` or an error code. The words are the screen's.
- **Check first, ask second.** The layout is read on its board before anything is asked or changed, so the unsaved-changes question (ADR 0047, 0104) comes only for a file that will open, and every reason it will not stays beside the field.
- **A drop imports only where Open is shown.** Elsewhere a dropped file is ignored, so it never reaches a connected keyboard and the browser does not leave the app.

## Alternatives

- Keep the main bar button opening the file picker, with links under ▾: two ways to learn.
- Take a drop anywhere: a stray one would import into the keyboard.

## Consequences

- Opening a file from the top bar is one click more: Open, then Choose.
- With a keyboard connected, the file is read once to check it and once to commit it.

## Kept true by

`src/ui/open-layout.click.test.tsx`, `src/ui/open-file.click.test.tsx`, `src/config/layout-source.test.ts`
