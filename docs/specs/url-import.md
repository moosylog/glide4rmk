# Opening a file or a link

Opening or importing a layout (TOML or MoErgo JSON) from a file or a public link. Decisions it follows: ADR 0011, 0012, 0019, 0023, 0047, 0104 and 0133.

## What it promises

- **One Open** (`src/ui/OpenLayout.tsx`), on the start screen and in the dialog behind the top bar's **Open…** / **Import…** (`src/ui/OpenDialog.tsx`): **Choose a file, or drop it here**, and **Or paste a link**, on the same card (ADR 0134). Enter opens; pasting never does. A drop works on these two only; anywhere else a dropped file is ignored (`src/ui/useStrayDrops.ts`). Ctrl+V in the editor is untouched.
- **One source** (`readLayoutSource` in `src/config/layout-source.ts`): a file or a link becomes `{ name, text }` or an error with a stable code. It never throws and changes nothing.
  - The type is decided from name and content, the same way for both: a `.toml` or `.json` name, or no extension (a gist) and text; binary content is refused.
  - A download goes straight to the link's host, never through a proxy or third party; a simple `fetch` without custom headers. It stops after 30 seconds, stops reading past 5 MB, and can be cancelled; closing cancels, and a late answer is ignored. One open runs at a time.
- **Which links** (`parseLayoutUrl` in `src/config/url-import.ts`):
  - `github.com/<owner>/<repo>/blob/<ref>/<path>` and `/raw/<ref>/<path>` normalize to `raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>`, which is also accepted directly.
  - `gist.github.com/<user>/<gistId>` (revision links, `/raw` links, userless `/<gistId>` and `#file-*-toml`/`#file-*-json` fragments) normalizes to `gist.githubusercontent.com/.../raw...`, also accepted directly.
  - Direct `http://` and `https://` links ending in `.toml` or `.json`.
- **Error codes**, each worded in both voices in `src/ui/shared/terms-open.ts`, shown beside the field with what was typed kept: `empty`, `not-a-link`, `not-web`, `password`, `github-page`, `unsupported-type`, `not-found`, `denied`, `server`, `offline`, `blocked` (the browser says no more than that the download failed, as for a host without CORS), `timeout`, `too-large`, `empty-file`, `web-page`, `unreadable`, `wrong-board`, `not-one-file`, `cancelled`.
- **Nothing changes until the layout is read.** `useDocumentTransfer().importSource` (`src/ui/shared/transfer-actions.ts`) checks it first:
  - Offline, it is opened on its own board (`App.tsx`); only then, if the open layout has unsaved changes, it asks before replacing it (ADR 0047, 0104).
  - Connected, it is read for this keyboard (`readLayoutFile`), converting from the other MoErgo board, then committed once through `importLayoutFile` (`src/workbench/import-file.ts`, ADR 0079), Guard, Draft/Live and `sync/`, with the result in `TransferReportPanel`. The `import_layout` call takes the same commit.

## Files

| File | Job |
|---|---|
| `src/config/url-import.ts` | `parseLayoutUrl`, `LayoutText` |
| `src/config/layout-source.ts` | `readLayoutSource`, `refusedLayout`, the error codes |
| `src/ui/OpenLayout.tsx` | the one Open: choose, drop, paste, cancel, errors |
| `src/ui/OpenDialog.tsx` | the same in a dialog, from the top bar |
| `src/ui/useStrayDrops.ts` | a file dropped elsewhere is ignored |
| `src/ui/shared/transfer-actions.ts` | `importSource`: check, ask, open or commit, report |
| `src/workbench/import-file.ts` | `readLayoutFile`, `importLayoutFile` |
| `src/App.tsx` | opening without a keyboard |

## Tests

`src/config/url-import.test.ts`, `src/config/layout-source.test.ts`, `src/workbench/url-import.test.ts`, `src/ui/open-layout.click.test.tsx`, `src/ui/open-file.click.test.tsx`, `src/ui/shared/transfer-actions.test.tsx`, `src/ui/FileMenus.test.tsx`, `src/ui/ConnectScreen.test.tsx`.

## Known limits

- By link: only public files on hosts that allow browser downloads (CORS); no private repositories.
- Single layout files only; RMK's layout files have no includes to follow.
