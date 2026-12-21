# Architecture evaluation

What is still open in GLIDE4RMK's architecture, and why it matters. What holds is in `ARCHITECTURE.md`; what to do, and in what order, is in `docs/plans/reviewer-points.md` and `docs/todo.md`. A point that a pull request settles is removed here in that pull request.

## Verdict

The architecture holds where it matters most: every bulk change is a pure operation judged once by Guard and committed as one Undo step; every write to the keyboard reads fresh, writes only the difference and reads it back; every kind of stored item is one record; the layer rules are tests with empty baselines; and the workbench runs without the screens, so the screens, Flows and a future assistant are callers of one thing. What is left is to group the rest of the state, to make `model/` the bottom layer, to define each board once, to check the simulation against a real keyboard, and to offer the workbench to an assistant.

## What a critical reviewer would still raise

1. **State shape (todo 74, S6 and S7).** The state is the layout (`base`, `want`, `basedOn`, `history`), `notes`, `reports` and `link`. Still flat: the screen's `mode`, `uiLayer`, `selection` and `hoverLeds` (not yet `view`). The draft edits of one item kind each (`keyStage`, `encoderStage`, `slotStage`, `paint`, `erase`, `draftReset`, `conditionalDraft…`, `pointingDraft…`, `lightingStateSet`) are actions of their own beside `wantSet`, and four actions say a read came back (`draftStored`, `realtimeStored`, `pointingReloaded`, `encoderLoaded`). Two screens dispatch state that is not theirs: the side panel's busy message (`ui/sidepanel/SidePanel.tsx`) and the Bluetooth card's report (`ui/device/BleCard.tsx`). A Paint stroke is one Undo step through `historyStroke` (`ui/draft/useHistory.ts`), not through the io.
2. **The simulated board is a second firmware (todo 22, 78).** One contract suite (`session/contract.ts`) runs on every simulated board and, by hand with a flag, on a real keyboard. Nothing in CI has seen a real keyboard's answers, and the browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation.
3. **A board is defined three times (todo 73).** Its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, tables of its own, the one file the size rule still exempts) and its offline board (`session/offline/go60.ts` borrows the Glove80's simulated board). More RMK keyboards (todo 49) would each add three.
4. **`model/` is not the bottom layer (todo 83).** Files in `model/` import domain types from `session/types.ts` (the layer metadata, the lighting topology, the runtime rules) and image and patch types from `sync/`, and `model/workbench-state.ts` calls itself an interim home. A change to the session interface's types reaches pure code, and the boundary test cannot say "model imports nothing above it".
5. **An assistant cannot reach the workbench yet (todo 48).** Inputs are JSON Schema (ADR 0078), and `workbench/queries.ts` and `workbench/calls.ts` list what a caller reads and calls; nothing offers them to an assistant. Flows change only what you want (ADR 0025): they never Send or switch Draft and Live, and should not start to.

## Measurements (14 December 2026, `master` at `f20a099`; 2 cores, Node 22)

Re-measured on 21 December: `model/` imports (12 files without tests import `session/`, 2 import `sync/`), the state's action kinds (35), `session/mock/glove80.ts` (623 lines). The rest are of 14 December.

| | |
|---|---|
| Lines (non-test, without `src/test/` and the vendor) | `ui/` 28,537 (238 files); `model/` 9,855; `session/` 7,530; `workbench/` 5,643; `operations/` 3,067; `config/` 1,930; `sync/` 1,346; `domain/` 782; `capabilities/` 414; `layers/` 252; `firmware/` 225; total 59,581 |
| Biggest files | `session/mock/glove80.ts` 623; `session/link-lighting.ts` 486; `ui/icons.tsx` 479; `session/link-lighting-reads.ts` 476 |
| State | 11 top-level fields (28 on 7 December, 48 before ADR 0058); 35 action kinds |
| Baselines | wire-package imports in `ui/` 0; screens dispatching edits 0; raw firmware field reads 0 |
| Direct session calls | `workbench/io-*.ts` without tests 23 (reads, the try-out overlay 2, device settings); `ui/` 4 files, reads only |
| `model/` imports | 12 files without tests import `session/`, 2 import `sync/` |
| Tests | 318 files, 3,153 tests (1 skipped); 127 s wall, 44 s in tests; the 49 `*.click.test.tsx` files take 27 s of it |
| `tsc -b` / `oxlint` / `vite build` | 12 s / 0.3 s (15 warnings, all `only-export-components`) / 0.9 s |
| CI | Checks on a pull request about 3.2 min; deploy about 2.6 min |
| Bundle | first load (entry, React, app-shared) 503 kB (148 kB gzip); largest chunk `workbench-shared` 316 kB (103 kB gzip); WASM `moergo_config_wasm` 1.91 MB, `rynk_wasm` 1.57 MB; jq 0.82 MB (worker, on first use) |

To measure again: lines with `wc -l` over each folder without tests; the state by counting `WorkbenchState`'s fields and `WorkbenchAction`'s kinds (`model/workbench-state.ts`); tests with `npx vitest run --reporter=json`; CI with `gh api repos/moosylog/glide4rmk/actions/runs`; the bundle with `npx vite build`; `model/`'s imports with `rg -l 'from "\.\./(\.\./)?session' src/model --glob '!*.test.*'`.
