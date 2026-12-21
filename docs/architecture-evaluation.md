# Architecture evaluation

What is still open in GLIDE4RMK's architecture, and why it matters. What holds is in `ARCHITECTURE.md`; what to do, and in what order, is in `docs/plans/reviewer-points.md` and `docs/todo.md`. A point that a pull request settles is removed here in that pull request.

## Verdict

The architecture holds where it matters most: every bulk change is a pure operation judged once by Guard and committed as one Undo step; every write to the keyboard reads fresh, writes only the difference and reads it back; every kind of stored item is one record; the layer rules are tests with empty baselines; `model/` imports nothing above itself (no file imports `session/` or `sync/`); there is no runtime import cycle; and the workbench runs without the screens, so the screens, Flows and an assistant (WebMCP, ADR 0090) are callers of one thing. What now costs most is not structure but the time of a check: the whole suite takes 123 s and `t:related` still saves almost nothing for a core file (todo 101). Next come two cheap hardenings of the write path (todo 102, 103) and checking the simulation against a real keyboard (todo 22, 78).

## What a critical reviewer would still raise

Ranked by cost of delay; "do now" and "do next" points are in `docs/todo.md`.

1. **A check costs 123 s, and `t:related` does not shorten it for core files (todo 101; do now, M).** The whole suite is 348 files and 3,448 tests; of the summed time, importing, setup and the environment take about 107 s and the tests 92 s. The first half is done (every core, the threads pool, the module cache on disk); `t:related` on a core file still runs 159 of 348 files in 105 s, because every screen test imports the whole app. Every session and every push pays this.
2. **The write path is tested by examples only (todo 103; do next, M).** `sync/plan.ts` and `sync/round-trip.ts` have fixture tests; no test generates images, so "writes only the difference" and "reads back what was wanted" hold for the cases someone thought of.
3. **The write-path guard looks only at `workbench/io-*.ts` (todo 102; do next, S).** With the guard's own pattern, the rest of `src/` outside `session/` and `sync/` has no write call except the two allowed ones, so a guard over all of it costs nothing now and catches the first stray write.
4. **The simulated board is a second firmware (todo 22, 78; do next, M).** One contract suite (`session/contract.ts`) runs on every simulated board and, by hand with a flag, on a real keyboard. A contract run can be recorded and replayed in CI (`session/record-session.ts`, ADR 0091), but nothing in CI has yet seen a real keyboard's answers; the browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation.
5. **Left alone (evidence says not worth it now).** The 33 import cycles `madge` lists are all type-only (29 through `workbench/io.ts` or `workbench/apply.ts`, 5 between `ui/terms.ts` and its parts, a few in `model/boards/`); with type imports skipped there are none, and TypeScript erases them: leave. Three source files are close to the size limit (`session/link-lighting.ts`, `ui/icons.tsx`, `session/link-lighting-reads.ts`); the size guard will force the split when one grows: leave. `tsc -b` is 17.9 s on a second measurement (17.3 s before; 12 s a week ago), still above 12 s, and oxlint's `only-export-components` warnings are 16: re-measure with `npm run measure` once a week and act on a third run above 12 s.

Dropped: that `ui/` is too large (no cost shown: it is 406 of 1,002 files, and a change to it touches the same files as before) and that the docs are duplicated (the three pages each hold one view of an item and are edited together by rule).

## Measurements (2026-12-21, `master` at `607531df544733e02a9f50d086e1bae2a750c44d`; 2 cores, Node 22.23.5)

| | |
|---|---|
| Lines (non-test, without `src/test/`, `src/architecture/` and the vendor; `.ts` and `.tsx`) | `ui/` 30,004; `model/` 10,707; `session/` 7,604; `workbench/` 6,710; `operations/` 3,043; `sync/` 2,278; `config/` 2,083; `domain/` 786; `capabilities/` 414; `firmware/` 225; `layers/` 130; total 63,984 |
| Files under `src/` (without the vendor) | 1,002 (`ui/` 406, `model/` 149, `workbench/` 123, `session/` 89, `operations/` 51, `test/` 50, `config/` 39, `sync/` 38) |
| Biggest source files | `session/link-lighting.ts` 486; `ui/icons.tsx` 479; `session/link-lighting-reads.ts` 476; the file-size budget list has 0 entries |
| Boundaries | baseline entries: boundaries 0, dispatching 0, probing 0; `model/` files importing `session/` 0, `sync/` 0; import cycles 33 with type imports, 0 without; write calls outside `session/` and `sync/` 6 (`io-device.ts` 4, `io-try-out.ts` 2) |
| Tests | whole run: 3,449 tests in 348 files (1 skipped), 123 s wall (transform 4.09s, setup 17.66s, import 67.11s, tests 92.13s, environment 18.24s; summed over files); 59 `*.click.test.tsx` |
| `t:related` | `workbench/reducer.ts`: 1,284 tests in 159 files (1 skipped), 105 s wall (transform 2.70s, setup 7.46s, import 57.48s, tests 93.09s, environment 17.39s; summed over files); `model/key-slots.ts`: 802 tests in 104 files, 88 s wall (transform 2.60s, setup 4.76s, import 43.05s, tests 80.13s, environment 19.19s; summed over files) |
| `tsc -b` / `oxlint` | 17.9 s / 0.5 s (16 warnings) |
| CI on `master` (latest 6 commits, successful runs) | check 106 to 156 s; e2e 43 to 76 s; WASM clients 6 to 17 s; production deploy by hand 139 to 199 s |
| Churn, last 30 commits | `docs/todo.md` in 20, `docs/adr/README.md` in 11, `docs/architecture-evaluation.md` in 9, `docs/plans/reviewer-points.md` in 9; most changed code: `ui/keymap/KeymapCenter.tsx` 4, `workbench/reducer.ts` 4; 119 commits in 14 days; files per commit in the last 12: median 8, from 2 to 36 |
| Docs | 95 ADRs, 129 pages (`docs/**/*.md`, ADRs included), 20 todo items (1 parked); pages naming a layer's folder: `ui/` 91, `workbench/` 76, `model/` 68, `config/` 33, `operations/` 26, `session/` 26, `sync/` 26, `domain/` 15, `capabilities/` 12, `layers/` 10, `firmware/` 1 |

Before todo 101 (21 December, `0233eec70c1be17517bf1c3ce6c39db7ab7b901f`, 2 cores, this workspace): the whole suite 239 s (203 s on the machine of the first table that day, where `t:related` on `workbench/reducer.ts` took 179 s); 14 December: 318 files, 3,153 tests, 127 s.

To measure again: `npm run measure` prints every row of this table (`-- --quick` leaves out the suite, `t:related`, `tsc` and `oxlint`, which take about 5 minutes; `-- --related <file>,<file>` names the files for the `t:related` row; `scripts/measure.mjs`). Paste its output here with the date and the full `master` SHA it prints.
