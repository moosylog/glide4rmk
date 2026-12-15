# 0079. Importing a file is the workbench's

**Status:** Accepted

**History:** Accepted (#198), todo 84. Amends ADR 0023: the import is still a commit, now also a call in the catalog.

## Context

ADR 0023 made an import one commit (`io.importLayout`), but reading the file into a `LayoutImport` stayed on the screen, in `useDocumentTransfer` (`ui/transfer-actions.ts`): the board's file tools, the names the keyboard gives its effects, the format, the conversion from the other MoErgo board, and what the file keeps beside the keys (behavior names, add-on modules, marked key groups). A caller without the screens (a test, later an assistant through WebMCP, todo 48) could only commit a file it had parsed itself, with the config package's own functions, and would have to repeat the screen's choices about which notes come with the file.

## Decision

- **Reading and committing a file is one workbench function**, `importLayoutFile` (`src/workbench/import-file.ts`): file text in, an answer out, either where the import went with what it applied and skipped, or a refusal with its reason (`unsupported` without file tools, `invalid` for a file that cannot be read or does not fit, Guard's reasons for a change it stops). It commits through `io.importLayout`, so the import is still judged once by Guard and is one Undo step (ADR 0023).
- **Open uses it, and so does `import_layout`** in the workbench's `catalog()` (`src/workbench/calls.ts`). Its input is the file's text; its answer is plain data (`went`, `changed_keys`, `applied`, `skipped`, `notes`). The screen keeps its words, its report, its file picker and its copy of the file for Save.
- **It is a call, not an operation.** As ADR 0023 says, its input is a file and it may read the keyboard before it can be placed; an operation is a pure change of one image.
- On a layout file, Open opens the file in place of the open one (ADR 0047); `import_layout` puts the file over the open layout, as the workbench always has without the shell, within the open file's limits.

## Alternatives

- Leaving the parse on the screen and offering `io.importLayout` to callers: its input is a parsed file holding a function, which no JSON caller can make.
- `import_layout` as an operation: see ADR 0023.

## Consequences

- An error reading the file reaches the screen as a refusal, in the same words as before.
- A JSON caller can import any file the top bar can open, with the keyboard's own limits.

## Kept true by

`src/test/headless.test.ts`, `src/workbench/io-import.test.ts`, `src/ui/transfer-actions.test.tsx`
