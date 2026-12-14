# Architecture evaluation

Does GLIDE4RMK's architecture do what `ARCHITECTURE.md` says it does, and what would a critical reviewer flag? Each idea is judged against the code, with the file that shows it. The numbers are in one dated section at the end, so the judgement stays true while the numbers age. What to do about it, and in what order, is in `docs/plans/reviewer-points.md` and `docs/todo.md`; this page only says why. A point a pull request settled says which one.

## Verdict

The architecture holds where it matters most: every bulk change is a pure operation judged once by Guard and committed as one Undo step, every write to the keyboard (Send, each Live edit, the condition rules, imports, Undo in Live) reads fresh, writes only the difference and reads it back, and the layer rules are tests whose baselines are empty. Its centre holds since ADR 0058: the state stores both pictures, `base` and `want`, as images. Since 14 December the workbench also runs without the screens: one host (`workbench/host.ts`, #174) that the screens and the tests open, Guard on every key, slot, encoder, default-layer and history write in `makeIo` (#173), refusals that say why and changes that say where they went (#181), and a part the keyboard stores whole defined by one record (#185–#189). What is left is to define the items named by index once, to group the rest of the state, to give a caller without the screens readable inputs and queries, and to define each board once.

## The ideas, one by one

### 1. Two pictures, and a change is the difference (ADR 0018, 0058, 0075, 0076) — kept; items by index left (todo 71)

Kept: Review & send, Send and Undo work from `base` and what you want as two `KeyboardImage`s (`workbench/draft/send.ts`, `workbench/draft/changes.ts`). Every commit is one history step of patches (`model/history.ts`); a single Live edit is a commit too (`commitValues`, ADR 0055).

What you want is stored: `state.want` is a `KeyboardImage` beside `state.base` (ADR 0058). Screens read `want`, or a selector in `model/wanted.ts` where its shape is not theirs. Opening a keyboard reads through `readImage`, as Send does, and the connect bundle carries that image (#183, ADR 0075). A part stored whole is defined by one record in `sync/kinds/` (ADR 0076): its read, write, write phase, layer rewrite, Review & send area and file place, which the read, the planner, the writer, both layer rewrites, Review & send and the file code go through (#185–#189); `src/architecture/item-records.test.ts` keeps it out of them. Such an item is its image field, its record and its session call.

An item named by index has a record of its own shape (ADR 0077, `sync/kinds/indexed.ts`), and the whole parts are records of one item in the same list, `ITEM_RECORDS`, which the item list, the planner, the writer, the layer rewrites and Review & send loop over: ~~71a, the layer names, the default layer and a layer's lights, with the record's capability as its id~~ (#193); ~~71b, the morse profiles and the effect parameters, and the lighting controls' place in a file in their records~~ (#194).

Left: keys, encoders and slots are still a `switch` in `sync/items.ts`, `sync/plan.ts`, `sync/write.ts`, `workbench/draft/changes.ts` and `workbench/draft/layer-change.ts` (71c). No record has a schema yet (todo 75).

### 2. One way to the keyboard (ADR 0012, 0021, 0055, `docs/specs/sync.md`) — kept (#96, #97, #101)

Send, every commit in Live, each single Live edit (#97), the condition-rule table (`set_rules`, #96), Undo and Redo in Live, Live's own send (`workbench/host.ts`, #174) and RGB Apply (`workbench/realtime.ts`) go through `planSync` and `writePlan` and read back. The plan's order keeps the keyboard usable if writing stops: a macro region that reworks a macro it keeps goes before the keys that run it (#124). `src/architecture/live-writes.test.ts` fails on a new `session.…set…(` call in `workbench/io-*.ts`; it excepts only the try-out lights (the overlay, never stored) and `io-device.ts`.

The Device screen's Bluetooth, automatic switching and split latency are device settings, not the layout: they skip the draft by decision (ADR 0056, #101) and go through `io` (`workbench/io-device.ts`). What `ui/` still calls on the session is reads only: the matrix poll (`ui/matrix-poll.ts`) and the device cards' status reads (`ui/device/`). The topic subscriptions moved to the host (#174).

### 3. A change is a named, pure function (ADR 0019, 0020, 0031) — kept

`operations/catalog.ts` lists every bulk change; each is image in, image out, and imports nothing that writes (`src/architecture/boundaries.ts`, rule for `operations/`). Flows call the same catalog (`operations/flows/`, ADR 0025). The condition rules' Apply is the `set_rules` operation since #96. A file import is a commit, not an operation, by decision (ADR 0023).

### 4. A guard that understands the layout (ADR 0011, 0036, 0044) — kept

`makeIo` judges every key, slot, encoder, default-layer and Undo or Redo write before it is made (`workbench/guard-io.ts`, `judgeValues`, `judgeTravel`), in Draft and in Live, whoever calls (#173), and every draft-only edit through one path, `judgedEdit` (#192); a commit (operation, import, paste) is judged once, whole (`workbench/apply.ts`); Send checks the draft again for stops (`judgeSend`). With nobody to ask a question is a no (`guardOf`'s plain voice); the screen gives the judge its words and questions (`guardJudge`, `ui/guard/guardIo.ts`), and a refusal carries its `reason` and `findings`. A saved file is read back before it is written (`config/saved-check.ts`), and so is the layout the crash screen offers (#128, ADR 0060). The reference graph (`domain/sources.ts`) has rows for keys, encoders, combos, forks, morse slots and macros. Guard has no lighting rules today.

~~Not judged: the io's draft-only edits.~~ Settled by #192 (todo 82): Paint and erase, a layer's lights, the condition rules and pointing being edited, discarding one Review & send group, restoring a kept draft (`workbench/io-drafts.ts`) and the lighting controls in Draft (through the io's `draft`) go through `judgedEdit`: what the reducer would make of the edit is judged as a key is, and the edit is refused while Send runs. Dropping the whole draft is refused while Send runs but not judged, since it goes back to what the keyboard holds.

### 5. Layers that cannot lean the wrong way (ADR 0001, 0017) — kept above `sync/`; `model/` is not the bottom (todo 83)

The tests enforce: nothing below `ui/` imports it; `operations/` imports only pure layers; only `session/` and `model/wire.ts` import the generated wire package (#179, ADR 0071); screens never import a transport, a simulated board or the wire seam (`src/architecture/boundaries.test.ts`; the baseline is empty).

Below `sync/` the layers are a set, not a stack, and the set has grown: files in `model/` import types from `session/` (the layer metadata, the lighting topology, the runtime rules, all defined in `session/types.ts`), two import types from `sync/`, and the offline boards in `session/offline/` parse files with `config/`. `model/workbench-state.ts` calls itself an interim home in its header. "Plain data and pure functions" is true; "the layer everything else stands on" is not.

### 6. What a screen offers comes from capabilities (ADR 0002) — kept (#90, #92)

Every screen asks the capability set or an `offer()`, never a raw firmware field; `probing.baseline.json` is empty, and board presets are offers with their conditions. ADR 0002 and 0003 say Accepted.

## What a critical reviewer would raise

1. **State shape.** Grouped by owner since todo 74's first five steps (#175–#178, #182): the layout (`base`, `want`, `basedOn`, `history`), `notes`, `reports` (changed by one `reported` action, ADR 0069) and `link` (Draft or Live, the busy flags, the try-out lights; ADR 0070, 0074), with Draft or Live switched only by `io.setLive`. Left (todo 74 S6, S7): the one-kind draft edits (`keyStage`, `encoderStage`, `slotStage`, `paint`, `erase`, `draftReset`, `conditionalDraft…`, `pointingDraft…`, `lightingStateSet`) are still actions of their own beside `wantSet`, the reads (`draftStored`, `realtimeStored`, `pointingReloaded`, `encoderLoaded`) are four actions, and the screen's four fields (`mode`, `uiLayer`, `selection`, `hoverLeds`) are not yet `view`. Two screens still dispatch state that is not theirs: the side panel sets a busy message (`ui/sidepanel/SidePanel.tsx`, `busy`) and the Bluetooth card a report (`ui/device/BleCard.tsx`, `reported`).
2. **`ui/` is half the code.** Still about half, and it grew with the GLIDE ports (#158–#167); their logic went to `workbench/` (`layout-check.ts`, `row-reports.ts`) and only their words and windows to `ui/`. What a caller without the screens needed first has left: the host (#174), Guard in `makeIo` (#173), where a change went (`went`, #181), the kept draft, notes and Flow environment (#180), key addresses, layer kinds and the action catalog (#158). Left, each when its caller comes: the search over keys, layers and behaviors (`ui/keymap/pickSearch.ts`) and the device and matrix reads (`ui/device/`, `ui/matrix-poll.ts`) for the queries (todo 76); a Paint stroke as one Undo step (`historyStroke`, `ui/draft/useHistory.ts`) for a caller that paints (todo 74 S6).
3. **The simulated board is a second firmware.** Settled in part: one contract suite (`session/contract.ts`) runs on every simulated board and, by hand with a flag, on a real keyboard (#98, #103); it caught the simulation keeping the prior-idle time twice (#126). Still open: nothing in CI has seen a real keyboard's answers, and the browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation (todo 22, 78).
4. **The vendored WASM.** Two clients (`rynk-wasm`, `moergo-config-wasm`) are built by Nix from a flake with local patches (ADR 0033), never committed, and fetched from a CI branch by `scripts/setup-session.sh`. The supply chain is sound (keyed by the flake's hash) but single-sourced: a session or a contributor without that branch or Nix cannot run a test (todo 79). The first chunk asks for both, the file converter only for a macro's byte size (`model/macros.ts`) and a build's name (`session/build-identity.ts`), so it outweighs every script on the page (todo 77). Settled: the wire types have one seam (#179, ADR 0071), so a Rynk change reaches `session/` and `model/wire.ts` only.
5. ~~**Live writes that bypass `sync/`.**~~ Settled by #96 and #97 (idea 2).
6. ~~**Encoders and triggers in the graph.**~~ Settled: encoders are rows (`domain/sources.ts`), and a combo's or a fork's trigger is neither a use of a behavior (ADR 0053) nor a way to a layer (ADR 0061, #130).
7. ~~**Wording coverage.**~~ Settled by #167: every screen in `docs/wording.md` says Uses or Plain; `src/architecture/wording.ts` keeps it so.
8. ~~**Three files the size rule exempts.**~~ Settled by #104, #105, #106. The one file left on the list, `session/mock/glove80.ts`, is point 13.
9. ~~**One 1 MB chunk.**~~ Settled by #160: the screens, the Flows window and jq load when first opened, and the first load is under the 600 kB todo 21 asked for. What still weighs on the first load is the WASM (point 4, todo 77).
10. ~~**Tests are slow to run for one change.**~~ Settled by #116 (ADR 0059): pauses run on a fake clock, the simulated board answers without timers, `npm run t:related` runs only the tests a change reaches, and no test reaches the network (`src/test/setup.ts`).
11. **Each keyboard item once, half done.** A part stored whole is one record (#185–#189, idea 1), and so are the layer names, the default layer and a layer's lights (#193), the morse profiles and the effect parameters (#194). The other items named by index are not: each is a case in the item list, the planner, the writer, Review & send and the layer rewrite, and some in the reducer and the io. A new indexed item, or a change to how Rynk addresses one, is still several edits (todo 71).
12. ~~**The draft-only edits skip Guard and the busy check.**~~ Settled by #192 (todo 82): each is judged as a key is and refused while Send runs (idea 4).
13. **A board is defined three times.** Its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, tables of its own and the one file the size rule still exempts) and its offline board (`session/offline/go60.ts` borrows the Glove80's simulated board). More RMK keyboards (todo 49) would each add three (todo 73).
14. **`model/` is not the bottom layer.** It takes domain types from `session/types.ts` and patch and image types from `sync/` (idea 5), so a change to the session interface's types reaches pure code, and the boundary test cannot say "model imports nothing above it" (todo 83).
15. **A caller without the screens cannot read what it changes.** One case of `src/test/headless.test.ts` still fails on purpose: operation inputs of kind `value` that no caller can read and that are checked only at the top level (todo 75). `describe` (`operations/describe.ts`) gives keys, layers and profiles and a combo count; not combos, macros, lights, rules, the draft, usage, key details or battery, so a Flow writes those blind and WebMCP (todo 48) has nothing to read (todo 76).

## What is better than a reviewer would expect

- The architecture is tested, not described: boundaries, probing, dispatching, Live writes, item records, board facts, wording, modifiers, file size, the docs and the ADR index are each a test, and every baseline is empty (`src/architecture/`).
- Every screen opens on every simulated board (`ui/every-screen.test.tsx`), and screens are clicked through the real reducer, `io` and Guard (`src/test/mount.tsx`, ADR 0030).
- The workbench runs without React: `src/test/headless.test.ts` opens a keyboard and a file, runs an operation through Guard, answers its question without a dialog, sends in Draft and Live, undoes and runs a Flow, on the same host the screens open.

## Measurements (14 December 2026, `master` at `f20a099`; 2 cores, Node 22)

| | |
|---|---|
| Lines (non-test, without `src/test/` and the vendor) | `ui/` 28,537 (238 files); `model/` 9,855; `session/` 7,530; `workbench/` 5,643; `operations/` 3,067; `config/` 1,930; `sync/` 1,346; `domain/` 782; `capabilities/` 414; `layers/` 252; `firmware/` 225; total 59,581 |
| Biggest files | `session/mock/glove80.ts` 623; `session/link-lighting.ts` 486; `ui/keymap/LayerPointing.tsx` 485; `ui/icons.tsx` 479; `session/link-lighting-reads.ts` 476 |
| State | 11 top-level fields (28 on 7 December, 48 before ADR 0058); 35 action kinds |
| Baselines | wire-package imports in `ui/` 0; screens dispatching edits 0; raw firmware field reads 0 |
| Direct session calls | `workbench/io-*.ts` without tests 23 (reads, the try-out overlay 2, device settings); with their tests 55 (the 53 of 7 December counted them); `ui/` 4 files, reads only |
| Wire package | imported by 25 files in `session/` and by `model/wire.ts`, nothing else without tests |
| `model/` imports | 12 files without tests import `session/`, 2 import `sync/` (8 and none on 7 December) |
| A new keyboard item | Whole: `autoMouseLayers` in 8 files without tests (the image, its record and the record list, the session 3, the test helpers 2; 18 on 7 December). By index, files that name the kind (`kind: "…"`, `case "…"`; a few are another kind of the same name): `key` 16, `encoder` 20, `slot` 9, `lighting` 9, `effectParam` 7, `layerMetadata` 6, `defaultLayer` 6, `morseProfile` 5 |
| Operations | 33 listed; 18 inputs of kind `value` |
| Tests | 318 files, 3,153 tests (1 skipped); 127 s wall, 44 s in tests; the 49 `*.click.test.tsx` files take 27 s of it; slowest `ui/every-light-removed.click.test.tsx` 2.1 s, `ui/clipboard/magic-clipboard.click.test.tsx` 1.8 s |
| `tsc -b` / `oxlint` / `vite build` | 12 s / 0.3 s (15 warnings, all `only-export-components`) / 0.9 s |
| CI | Checks on a pull request about 3.2 min; deploy about 2.6 min (the last 40 runs) |
| Bundle | first load (entry, React, app-shared) 503 kB (148 kB gzip); largest chunk `workbench-shared` 316 kB (103 kB gzip); WASM, both asked for by the first chunk: `moergo_config_wasm` 1.91 MB, `rynk_wasm` 1.57 MB; jq 0.82 MB (worker, on first use) |
| Wording | 28 screens: 24 Uses, 4 Plain |
| Session contract | 17 promises |
| A recent change | #188 (the pointing configuration and the wake layers as records): 18 files, `sync/` 8, `workbench/` 4, `layers/` 1, `src/architecture/` 1, docs 4 |
| Commits | last 30 without merges: median 14 files, p75 26, max 143 |

To measure again: lines with `wc -l` over each folder without tests; the state by counting `WorkbenchState`'s fields and `WorkbenchAction`'s kinds (`model/workbench-state.ts`); tests with `npx vitest run --reporter=json`; CI with `gh api repos/moosylog/glide4rmk/actions/runs`; the bundle with `npx vite build` (the first load is the scripts the built page loads at once, the WASM the files the first chunk names); a new keyboard item with `rg -l autoMouseLayers src --glob '!*.test.*'` and, per indexed kind, `rg -l 'kind: "key"|case "key"' src --glob '!*.test.*'`; the wire package with `rg -l vendor/rynk-wasm src --glob '!*.test.*'`; `model/`'s imports with `rg -l 'from "\.\./(\.\./)?session' src/model --glob '!*.test.*'`; operations from `catalog()`; wording from `docs/wording.md`; the contract from `SESSION_CONTRACT` (`session/contract.ts`).
