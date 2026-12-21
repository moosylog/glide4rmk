# Architecture evaluation

What is still open in GLIDE4RMK's architecture, and why it matters. What holds is in `ARCHITECTURE.md`; what to do, and in what order, is in `docs/plans/reviewer-points.md` and `docs/todo.md`. A point that a pull request settles is removed here in that pull request.

## Verdict

The architecture holds where it matters most: every bulk change is a pure operation judged once by Guard and committed as one Undo step; every write to the keyboard reads fresh, writes only the difference and reads it back; every kind of stored item is one record; the layer rules are tests with empty baselines; `model/` imports nothing above itself (no file imports `session/` or `sync/`); there is no runtime import cycle; and the workbench runs without the screens, so the screens, Flows and an assistant (WebMCP, ADR 0090) are callers of one thing. What now costs most is not structure but the time of a check: the whole suite takes 123 s and `t:related` still saves almost nothing for a core file (todo 101). The write path is also tested on generated pairs of images. Next comes checking the simulation against a real keyboard (todo 22, 78).

## What a critical reviewer would still raise

Ranked by cost of delay; "do now" and "do next" points are in `docs/todo.md`.

1. **A check costs 91 s, and `t:related` still keeps most of it for core files (todo 101; do now, M).** The first half (every core, the threads pool, the module cache on disk) and the second half so far (React's production element factory in tests: the development one captures a stack per element) took the whole suite from 239 s to 91 s; `t:related` on a core file runs 159 of 349 files in 73 s, 80% of the whole suite, because every screen test imports the whole app and renders with the development React DOM. Every session and every push pays this.
2. **The simulated board is a second firmware (todo 22, 78; do next, M).** One contract suite (`session/contract.ts`) runs on every simulated board and, by hand with a flag, on a real keyboard. A contract run can be recorded and replayed in CI (`session/record-session.ts`, ADR 0091), but nothing in CI has yet seen a real keyboard's answers; the browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation.
3. **Left alone (evidence says not worth it now).** The 33 import cycles `madge` lists are all type-only (29 through `workbench/io.ts` or `workbench/apply.ts`, 5 between `ui/terms.ts` and its parts, a few in `model/boards/`); with type imports skipped there are none, and TypeScript erases them: leave. Three source files are close to the size limit (`session/link-lighting.ts`, `ui/icons.tsx`, `session/link-lighting-reads.ts`); the size guard will force the split when one grows: leave. `tsc -b` is 17.9 s on a second measurement (17.3 s before; 12 s a week ago), still above 12 s, and oxlint's `only-export-components` warnings are 16: re-measure with `npm run measure` once a week and act on a third run above 12 s.

Dropped: that `ui/` is too large (no cost shown: it is 406 of 1,002 files, and a change to it touches the same files as before) and that the docs are duplicated (the three pages each hold one view of an item and are edited together by rule).

## Measurements (2026-12-21, `master` at `fcf2d6c7e725086dac8805dd099ac40b5220bdad`; 2 cores, Node 22.23.5)

| | |
|---|---|
| Lines (non-test, without `src/test/`, `src/architecture/` and the vendor; `.ts` and `.tsx`) | `ui/` 30,004; `model/` 10,707; `session/` 7,604; `workbench/` 6,710; `operations/` 3,043; `sync/` 2,278; `config/` 2,083; `domain/` 786; `capabilities/` 414; `firmware/` 225; `layers/` 130; total 63,984 |
| Files under `src/` (without the vendor) | 1,004 (`ui/` 406, `model/` 149, `workbench/` 123, `session/` 89, `operations/` 51, `test/` 51, `config/` 39, `sync/` 39) |
| Biggest source files | `session/link-lighting.ts` 486; `ui/icons.tsx` 479; `session/link-lighting-reads.ts` 476; the file-size budget list has 0 entries |
| Boundaries | baseline entries: boundaries 0, dispatching 0, probing 0; `model/` files importing `session/` 0, `sync/` 0; import cycles 33 with type imports, 0 without; write calls outside `session/` and `sync/` 6 (`io-device.ts` 4, `io-try-out.ts` 2) |
| Tests | whole run: 3,452 tests in 349 files (1 skipped), 91 s wall (transform 2.95s, setup 13.65s, import 51.82s, tests 63.70s, environment 12.74s; summed over files); 59 `*.click.test.tsx` |
| `t:related` | `workbench/reducer.ts`: 1,284 tests in 159 files (1 skipped), 73 s wall (transform 2.44s, setup 5.51s, import 43.05s, tests 58.38s, environment 12.69s; summed over files); `model/key-slots.ts`: 802 tests in 104 files, 55 s wall (transform 1.89s, setup 3.34s, import 31.13s, tests 42.51s, environment 13.01s; summed over files) |
| `tsc -b` / `oxlint` | 12.5 s / 0.3 s (16 warnings) |
| CI on `master` (latest 6 commits, successful runs) | check 101 to 136 s; e2e 43 to 78 s; WASM clients 10 to 16 s; production deploy by hand 139 to 199 s |
| Churn, last 30 commits | `docs/todo.md` in 22, `docs/plans/reviewer-points.md` in 11, `docs/architecture-evaluation.md` in 10, `docs/adr/README.md` in 10; most changed code: `ui/keymap/KeymapCenter.tsx` 4, `ui/Workbench.tsx` 4; 112 commits in 14 days; files per commit in the last 12: median 5, from 1 to 12 |
| Docs | 95 ADRs, 129 pages (`docs/**/*.md`, ADRs included), 17 todo items (1 parked); pages naming a layer's folder: `ui/` 91, `workbench/` 76, `model/` 68, `config/` 33, `operations/` 26, `session/` 26, `sync/` 26, `domain/` 15, `capabilities/` 12, `layers/` 10, `firmware/` 1 |

Before todo 101 (21 December, `0233eec70c1be17517bf1c3ce6c39db7ab7b901f`, 2 cores, this workspace): the whole suite 239 s (203 s on the machine of the first table that day, where `t:related` on `workbench/reducer.ts` took 179 s); 14 December: 318 files, 3,153 tests, 127 s.

To measure again: `npm run measure` prints every row of this table (`-- --quick` leaves out the suite, `t:related`, `tsc` and `oxlint`, which take about 5 minutes; `-- --related <file>,<file>` names the files for the `t:related` row; `scripts/measure.mjs`). Paste its output here with the date and the full `master` SHA it prints.
