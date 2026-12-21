# Architecture evaluation

What is still open in GLIDE4RMK's architecture, and why it matters. What holds is in `ARCHITECTURE.md`; what to do, and in what order, is in `docs/plans/reviewer-points.md` and `docs/todo.md`. A point that a pull request settles is removed here in that pull request.

## Verdict

The architecture holds where it matters most: every bulk change is a pure operation judged once by Guard and committed as one Undo step; every write to the keyboard reads fresh, writes only the difference and reads it back; every kind of stored item is one record; the layer rules are tests with empty baselines; `model/` imports nothing above itself (no file imports `session/` or `sync/`); there is no runtime import cycle; and the workbench runs without the screens, so the screens, Flows and an assistant (WebMCP, ADR 0090) are callers of one thing. What now costs most is not structure but the time of a check: the whole suite takes 127 s and `t:related` still saves almost nothing for a core file (todo 101). Next come two cheap hardenings of the write path (todo 102, 103) and checking the simulation against a real keyboard (todo 22, 78).

## What a critical reviewer would still raise

Ranked by cost of delay; "do now" and "do next" points are in `docs/todo.md`.

1. **A check costs 127 s, and `t:related` does not shorten it for core files (todo 101; do now, M).** The whole suite is 348 files and 3,448 tests; of the summed time, importing, setup and the environment take about 100 s and the tests 96 s. The first half is done (every core, the threads pool, the module cache on disk); `t:related` on a core file still runs 159 of 348 files in 109 s, because every screen test imports the whole app. Every session and every push pays this.
2. **The write path is tested by examples only (todo 103; do next, M).** `sync/plan.ts` and `sync/round-trip.ts` have fixture tests; no test generates images, so "writes only the difference" and "reads back what was wanted" hold for the cases someone thought of.
3. **The write-path guard looks only at `workbench/io-*.ts` (todo 102; do next, S).** With the guard's own pattern, the rest of `src/` outside `session/` and `sync/` has no write call except the two allowed ones, so a guard over all of it costs nothing now and catches the first stray write.
4. **The simulated board is a second firmware (todo 22, 78; do next, M).** One contract suite (`session/contract.ts`) runs on every simulated board and, by hand with a flag, on a real keyboard. A contract run can be recorded and replayed in CI (`session/record-session.ts`, ADR 0091), but nothing in CI has yet seen a real keyboard's answers; the browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation.
5. **The measurements are done by hand (todo 104; do next, S).** Refreshing this page takes about a dozen commands; one command would keep it cheap to keep current.
6. **Left alone (evidence says not worth it now).** The 33 import cycles `madge` lists are all type-only (29 through `workbench/io.ts` or `workbench/apply.ts`, 5 between `ui/terms.ts` and its parts, a few in `model/boards/`); with type imports skipped there are none, and TypeScript erases them: leave. Three source files are close to the size limit (`session/link-lighting.ts`, `ui/icons.tsx`, `session/link-lighting-reads.ts`); the size guard will force the split when one grows: leave. `tsc -b` 17.3 s against 12 s a week ago and oxlint's `only-export-components` warnings 16 against 15 are within what one run on a shared machine shows: re-measure next time.

Dropped: that `ui/` is too large (no cost shown: it is 406 of 1,002 files, and a change to it touches the same files as before) and that the docs are duplicated (the three pages each hold one view of an item and are edited together by rule).

## Measurements (21 December 2026, `master` at `2739987179d609fdf50f9abfd88f5e335a0100e3`; 2 cores, Node 22)

| | |
|---|---|
| Lines (non-test, without `src/test/` and the vendor; `.ts` and `.tsx`) | `ui/` 30,004; `model/` 10,707; `session/` 7,604; `workbench/` 6,710; `operations/` 3,043; `sync/` 2,278; `config/` 2,083; `domain/` 786; `capabilities/` 414; `firmware/` 225; `layers/` 130; total 63,984 |
| Files under `src/` | 1,002 (`ui/` 406, `model/` 149, `workbench/` 123, `session/` 89, `operations/` 51, `test/` 50, `config/` 39, `sync/` 38) |
| Biggest source files | `session/link-lighting.ts` 486; `ui/icons.tsx` 479; `session/link-lighting-reads.ts` 476; the file-size budget list is empty |
| Boundaries | baselines empty (layers, dispatching, probing); `model/` files importing `session/` 0, `sync/` 0; import cycles 33 with type imports, 0 without; write calls outside `session/` and `sync/` 6 (`io-device.ts` 4, `io-try-out.ts` 2, both allowed) |
| Tests | 348 files (59 `*.click.test.tsx`), 3,448 tests (1 skipped); whole run 203 s wall: tests 75 s, import 60 s, setup 15 s, environment 13 s, transform 11 s (summed over files); 14 December: 318 files, 3,153 tests, 127 s; after todo 101 (first half, on `0233eec70c1be17517bf1c3ce6c39db7ab7b901f`, this workspace, whose baseline run was 239 s): 127 s on a first run, 118 s on a second (tests 96 s, import 67 s, setup 17 s, environment 19 s, transform 4 s with the cache) |
| `t:related` | `workbench/reducer.ts`: 1,283 tests in 159 files, 179 s; `model/key-slots.ts`: 138 s; after todo 101 (first half): 109 s and 81 s |
| `tsc -b` / `oxlint` | 17.3 s / 0.4 s (16 warnings, all `only-export-components`) |
| CI on `master` (latest runs) | Checks 113 and 137 s; WASM clients 13 to 22 s; production deploy by hand 161 s |
| Churn, last 30 commits | `docs/todo.md` in 19, `docs/adr/README.md` in 12, `docs/plans/reviewer-points.md` in 8, this page in 8; most changed code: `workbench/reducer.ts` 5, `ui/keymap/KeymapCenter.tsx` 5; 123 commits in 14 days; files per commit in the last 12: median 10, from 2 to 36 |
| Docs | 95 ADRs, 129 pages, 16 todo items (1 parked); pages naming a layer's folder: `ui/` 91, `workbench/` 76, `model/` 68, `config/` 33, `operations/` 26, `session/` 26, `sync/` 26, `domain/` 15, `capabilities/` 12 |

To measure again: lines with `wc -l` over each folder without tests; churn with `git log --name-only` over the last 30 commits; tests with `npm run t` (whole) and `npm run t:related -- <file>`; cycles with `madge --circular` (and with `skipTypeImports` in a `.madgerc`); CI with `gh api repos/moosylog/glide4rmk/commits/<sha>/check-runs` and `actions/runs`; `model/`'s imports with `rg -l 'from "\.\./(\.\./)?session' src/model --glob '!*.test.*'`. Todo 104 makes this one command.
