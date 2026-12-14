# Plan: what a critical reviewer would raise (todo 57)

**Status:** Accepted (read 14 December 2026, #170). Checked against the code on `master` at `3462fed` (14 December 2026), not against `architecture-evaluation.md`. Where that page, `ARCHITECTURE.md` or `AGENTS.md` says otherwise, the code wins and this page says so. The numbers are in one dated section at the end, as the evaluation keeps them.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## In short

1. Fix what a caller without the screens gets wrong today: Send overwrites what the keyboard changed (todo 68), and single edits skip Guard (todo 69).
2. Make one workbench that is not React (todo 70), so the screens, the tests, Flows and WebMCP open the same one.
3. Define each keyboard item, wire type and board once (todo 71, 72, 73), with the state grouped by owner as it goes (todo 74).
4. Then what WebMCP reads and calls: inputs as JSON Schema (todo 75), read-only queries (todo 76), and WebMCP itself (todo 48).
5. Apart from these, any time: the converter loaded only when needed (todo 77), the main chunk split (todo 21), replayed keyboards (todo 78), the WASM from a release (todo 79), words per screen (todo 42).

The first three PRs are todo 68, 69 and 70 (see [Order](#order)): done in #171, #173 and #174, with what they left in todo 80 and 81.

## What the code says that the pages do not

- **Guard is not in front of every write for a caller without the screens.** (Fixed by #173.) `makeIo` judges operations, imports and Flows (`workbench/guard.ts`). `setKey`, `setSlot` and Undo/Redo are judged by `guardKeyWrites` (`workbench/guard-io.ts`), which only `ui/guard/guardIo.ts` puts in front of the io; `makeIo` alone commits them with `judged: true`, so `withTestWorkbench` and any later caller write them unjudged. `setDefaultLayer`, `setEncoder` and the lighting controls are judged by nobody, the screen included (`workbench/io-layers.ts`, `workbench/io-keys.ts`, `workbench/io-lighting.ts`). `ARCHITECTURE.md` ("so a caller other than the screen is judged too"), `AGENTS.md` ("every key and slot write passes `io`") and the evaluation's idea 4 are true only in the app.
- **Send with nobody to ask overwrites a change made on the keyboard.** (Fixed by #171.) `sendStaged` (`workbench/draft/send.ts`) asks `confirmOverwrite` when there is one and otherwise writes what you want over it, and answers ok. The screen passes a question; `plainKeyWriteVoice` and a caller of `makeIo` pass none. `KeyWriteVoice.confirmOverwrite` says "without one it asks nobody and does not": the code does. Live's own send (`UNATTENDED`) is right; Send in Draft is not.
- **State:** 28 fields (as the page says) and 50 action kinds (the page says 49).
- **The chunk:** jq is not in it: `ui/flows/browserJq.ts` loads it in a worker by URL. Both WASM clients load with the page; the 1.9 MB file converter only because `model/macros.ts` asks it for a macro's byte size and `session/build-identity.ts` for a build's name.
- **Wording:** 10 of 27 screens are Partly in `docs/wording.md`, not 9 of 24; todo 42 says 13.
- **A new keyboard item:** `autoMouseLayers` is named in 18 files without tests (the page says 17).
- **Todo 48** waits on item 3, which is done; it now waits on 69, 70, 75 and 76.
- **Todo 50** lists `ui/lighting/numberEntry.ts`: it is how a field behaves while typing, the screen's own; it stays, with that said in its header.

## The points

### 1. State shape

**Still true.** `WorkbenchState` (`model/workbench-state.ts`) has 28 top-level fields and 50 action kinds. Ten are the lighting reports, flat beside `base` and `want`; three are capacities the capability set already holds (`morseProfileCapacity`, `morseHoldTriggerPositionCapacity`, `autoMouseLayerCapacity`, beside `capabilities/`); three are layout notes with a type of their own (`LayoutNotes`, `model/history.ts`) that `workbench/notes.ts` maps field by field; four are the screen's (mode, layer on show, selection, hover). Of the 50 actions, nine say what is busy (`batchApplyStart`, `sendProgress`, `layerOperation*`, `lightingBusy`, `pointingWrite*` …), nine say what the keyboard reported (`topic*`, `lightingRefresh`, `extensionParamsLoaded`, `otherHalfChecked` …), ten are draft edits of one item kind each (`keyStage`, `encoderStage`, `slotStage`, `paint`, `erase`, `conditionalDraft` …) beside the general `wantSet`, and `batchMode` is dispatched only by the screens (`ui/draft/useDraft.ts`, `ui/draft/DraftKeeper.tsx`).

**What fixing it means.** Group the state by who owns each part, take what is defined elsewhere out of it, and make an edit one action whatever item it changes. Nothing in it names a board or a firmware feature by hand, so a new board or a new Rynk item adds no field and no action kind (todo 71 does the rest).

**Cost:** L in seven PRs, each S or M. **Items:** todo 74 (new); it serves 70, 71 and 48.

**The target.**

```ts
interface WorkbenchState {
  // The layout: two pictures and the steps between them (ADR 0018, 0058).
  base: KeyboardImage;
  want: KeyboardImage;
  basedOn: readonly { item: SyncItem; value: unknown }[];
  history: History;
  notes: LayoutNotes;            // labels, modules, keyGroups: beside the keys, never sent
  // What the keyboard said; never drafted, read through selectors.
  reports: { lighting: LightingReports; device: DeviceReports };
  // How this workbench reaches the keyboard.
  link: { mode: "draft" | "live"; busy: BusyFlags; tryOut: Record<number, LightingOverlayCell> };
  // What the person, or an assistant pointing for them, looks at.
  view: { section: Mode; layer: number; selection: Selection | null; hoverLeds: number[] | null };
}
// LightingReports: state, outputMode, controls, extension, extensionLayers, params,
// compiledScenes, conditionalScenes, compiledPolicy, overlay (today's `applied`).
// Capacities: read from the capability set, never kept in the state.
```

Eight fields and about 20 action kinds. `base`, `want`, `basedOn` and `history` stay at the top: hundreds of reads use them, and grouping them buys nothing. The view stays in the reducer: an assistant that selects keys for the person to look at needs it, and the screens' tests mount on it; what changes is that a screen dispatches only `view` actions, which the dispatching test can then say in one line instead of a baseline.

**The steps, one PR each.**

| Step | Moves | Fields | Action kinds | Size |
|---|---|---|---|---|
| S1 | The three capacities leave the state; they are the connect bundle's, which the capability set reads too (the first "define once"; #175) | 28 → 25 | 50 | S |
| S2 | `labels`, `modules`, `keyGroups` → `notes: LayoutNotes`; `workbench/notes.ts` stops mapping field by field (#176) | 25 → 23 | 50 | S |
| S3 | The ten lighting reports and `device` → `reports`; the nine report actions → one `reported` with the part it carries (ADR 0069; #177) | 23 → 13 | 50 → 42 | M |
| S4 | The nine busy actions → one `busy` with what changed (`model/busy-state.ts` keeps the shape; ADR 0070, #178) | 13 | 42 → 35 | S |
| S5 | `batchMode`, `busy`, `tryOut` → `link`; `batchMode` → `linkMode`, and `io.setLive` (with todo 70) so no screen dispatches it (`model/link-state.ts`, ADR 0074; #182) | 13 → 11 | 35 (counted again: S4 left 35, not 34) | M |
| S6 | The ten one-kind draft edits → `wantSet` (io computes the items, as `workbench/io-drafts.ts` already does for most), `batchDiscard` and `draftRestore` stay; the four reads (`draftStored`, `realtimeStored`, `pointingReloaded`, `encoderLoaded`) → one `read` | 11 | 35 → 22 | M |
| S7 | `mode`, `uiLayer`, `selection`, `hoverLeds` → `view`; `mode` and `uiLayer` → one `show` | 11 → 8 | 22 → 21 | M |

`testState` (`src/test/state.ts`) takes each step in one edit, as `AGENTS.md` intends. S1 and S2 can go any time; S3 before todo 76 (the queries read `reports`); S5 with todo 70; S6 after todo 71's first step, whose registry says what an item is.

### 2. `ui/` is half the code

**Still true.** `ui/` is 26,380 of 55,425 lines (48 %, 231 files; 18,708 in `.tsx`). Most of it is presentation. What is not, and where it goes:

| File | What it does | Where it belongs | A caller without the screens needs it first? |
|---|---|---|---|
| `ui/Workbench.tsx` | Builds the workbench: reducer, `keepingCurrent`, the io with Guard, the topic subscriptions, the reads after connect | A new workbench/host.ts (todo 70) | **Yes**: today only the test harness repeats it |
| `ui/guard/guardIo.ts` | Puts `guardKeyWrites` in front of the io | `makeIo` itself; the screen gives only the voice (todo 69) | **Yes** |
| `ui/draft/DraftKeeper.tsx` | Live's send 0.6 s after the last paint, rule or pointing change; Draft when the link is lost; the kept draft | The pause and the lost link: the host (todo 70); the kept draft: the host, through a storage the caller gives (done in #180) | **Yes** for Live |
| `ui/draft/useDraft.ts` | Switching Draft and Live (a dispatch, after the screen's question) | `io.setLive` (todo 70, S5); the question stays | **Yes** |
| The label and notes keepers (`ui/behaviors/`, `ui/properties/`) | Keep the behavior labels and notes per keyboard, read at connect | The host, through the same storage (`workbench/keeping.ts`, #180) | Yes, for names on a connected keyboard |
| `ui/flows/FlowsWindow.tsx` | Builds the Flow environment (`flowBoard`), as the harness does too | `flowEnvironmentOf` (`workbench/flows.ts`), which the host gives (#180) | Yes |
| `ui/lighting/whereItGoes.ts` | Says whether a change went to the file, the draft or the keyboard | A field of the io's result: `went` (`workbench/io-result.ts`, #181); the screen keeps only the Apply label's guess before the change | Yes: a caller must know whether to Send |
| `model/key-address.ts` | A key's place in words, also Guard's | Moved to `model/` (#158) | With todo 69 (Guard's findings name keys) |
| `model/action-catalog.ts` | The curated system and lighting actions, with hints | Moved to `model/` (#158) | With todo 75 (enums and descriptions) |
| `ui/keymap/pickSearch.ts` | Finds keys, layers and behaviors by name | Left in `ui/` by #158; `model/` when todo 76 needs it | With todo 76 ("find the volume key") |
| `ui/keymap/layer-kinds.ts` | How a key switches a layer, in GLIDE's words | Its rules in `model/layer-kinds.ts` (#158), the words stay | Later |
| `ui/clipboard/clipBar.ts` | Whether a paste fits | Left in `ui/` by #158 | Later: the operations already refuse what does not fit |
| `ui/draft/useHistory.ts` | A Paint stroke is one Undo step (`historyStroke`) | `io.beginStroke`/`endStroke` (with S6) | Only for a caller that paints |
| `ui/matrix-poll.ts`, `ui/device/` | The screens' own session reads (matrix, peripheral status, auto-switch, split latency) | Read-only queries (todo 76) | Yes for "how is the battery" |
| `ui/live/characters.ts`, `ui/locale.ts` | What character a key types in an OS layout | `model/` when todo 35 needs it | No |
| `ui/properties/useEffectsDraft.ts` | Effects staged on the screen until Apply | Stays: the io's `setExtensionState` is the caller's way | No |
| `ui/properties/useStudio.ts`, `ui/lighting/studioRunner.ts` | RGB Studio's working state and its worker; the effect is `model/lighting/studio.ts` | Stays | No |
| `ui/keymap/useComboFocus.ts`, `ui/behaviors/useBehaviorActions.ts`, `ui/keymap/pickCurrent.ts`, `ui/keymap/pickKeyMore.ts`, `ui/keymap/pickTiles.ts`, `ui/clipboard/clipStore.ts`, `ui/save-download.ts`, `ui/lighting/numberEntry.ts` | Gestures and screen state over `model/` and io | Stay | No |
| `ui/labels.ts`, `ui/behaviors/library.ts` | Words | Stay (todo 50 says so) | No |

**What fixing it means.** The rows marked yes leave first, as todo 69 and 70; the rest as todo 50 already says, when a caller needs them. The share of `ui/` drops little: the measure is that no row says yes.

**Cost:** S to M per row. **Items:** todo 50 (done in #158), 69, 70.

### 3. The simulated board is a second firmware

**Still true.** `session/contract.ts` holds 18 promises; `contract.test.ts` runs them on every simulated board, and a real keyboard runs them only by hand (`rynk:contract`). The browser smoke (`tests/e2e/smoke.spec.ts`) runs on the same simulation. Nothing in CI has ever seen a real keyboard's answers.

**What fixing it means.** Record a real keyboard: a session wrapper that writes every request and answer of a contract run to a transcript, kept in the repo per board and firmware build, and a session that replays it, on which the contract and the round-trip tests run in CI. A simulation that answers differently from the transcript fails. Todo 22 stays the hand check on hardware; its findings become transcripts.

**Cost:** M. **Items:** todo 22, 78 (new).

### 4. The vendored WASM

**Still true.** `rynk-wasm` and `moergo-config-wasm` are built by Nix from the flake with local patches (ADR 0033), never committed, and copied from the `ci/vendor-wasm-out` branch by `scripts/setup-session.sh`; this session's matched the flake. 85 files without tests import the wire package's types, so a Rynk change can reach 85 files. Both load with the page (1.56 MB and 1.91 MB), the converter for macro sizes and build names only.

**What fixing it means.**

- One seam for the wire types (todo 72): core code imports them from one file in `model/`, as screens already do through `model/action-types.ts`; only `session/` and that file import the package. A renamed Rynk type is then one edit, and a test keeps it so.
- The converter loads when a file is opened or saved (todo 77): macro sizes from Rynk's own count or a small pure function, the build name from `rynk-wasm`.
- The clients from a release (todo 79): CI publishes them as release assets named by `WASM_KEY`; the setup takes them from there and keeps the branch as the fallback, so a fork or a contributor without the branch can still run a test.

**Cost:** M, S, S. **Items:** todo 72 (done in #179: `model/wire.ts`, ADR 0071), 77, 79 (new).

### 7. Wording coverage

**Still true.** `src/architecture/wording.ts` stops a word the table holds from being written into a screen; 10 of 27 screens are Partly, 13 Uses, 4 Plain (`docs/wording.md`).

**What fixing it means.** Todo 42, a screen at a time, starting with the key editor's slot names and the macro step words. Not on WebMCP's way: tool descriptions come from the catalog and Guard's plain voice, never from `ui/terms.ts`, and stay so.

**Cost:** S per screen. **Items:** todo 42.

### 9. The 1 MB chunk

**Still true, and larger.** The main chunk is 1,139 kB (342 kB gzip), 80 kB more than on 7 December. jq is already out of it. The screens are all in it; React DOM is about a fifth of its source; the two WASM clients load with it.

**What fixing it means.** Load an area when it is first opened (`ui/areas.ts` knows them): everything but the keymap, so the Behavior Library, Layout properties with RGB Studio and the effects gallery, the Device screen and the Flows window; and the converter only for files (todo 77).

**Cost:** M. **Items:** todo 21, 77.

### Define once (new point)

**Still true.** A new keyboard item is named in 18 files (`autoMouseLayers`): its field in `sync/image.ts`, its item in `sync/items.ts`, its step in `sync/plan.ts`, its write in `sync/write.ts`, its read twice (`sync/read.ts` and again at connect, `workbench/open.ts`), its group in Review & send (`workbench/draft/changes.ts`), its layer rewrite twice (`workbench/draft/layer-change.ts`, `layers/management.ts`), its file keys (`config/document.ts`, `config/import-layout.ts`), the connect bundle, the state's types and the test helpers. A board is defined three times: its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, 623 lines of its own tables) and its offline board (`session/offline/go60.ts`, which borrows the Glove80's simulated board).

**What fixing it means.**

- **Each keyboard item once (todo 71).** One record per item kind: its image field, how it is read, compared, planned and written, how a layer move rewrites it, where Review & send lists it, its file key, the capability it needs, and its description and schema for WebMCP. `sync/` and the draft go through the records; a new Rynk item is one record and its session call. First step: the connect read goes through `readImage`, so the bundle carries an image and the second read goes (the evaluation's "Left" under idea 1; done in #183, ADR 0075). Second step: `autoMouseLayers` as the pattern, one record per item kind (`sync/kinds/`, `WHOLE_ITEMS`; #185, ADR 0076); it is named only in its record, the image, the session and the test helpers, and a guard keeps it so. Then the rest by group: the behavior settings (`behaviorOptions`, `behavior`, `holdTriggerPositions`; #186); the lighting controls (`layerPolicy`, `lightingState`, `program`, `extension`, `extensionOverlay`; #187); `pointing` and `wakeLayers` (#188); the macros and the rules (#189); left: the items named by index or tied to the layers (the default layer, layer names, keys, encoders, slots, a layer's lights, profiles, effect parameters), which need a record of their own kind: they are compared, planned and rewritten per index.
- **Each wire type once (todo 72)**, above.
- **Each board once (todo 73).** The profile is the one source; the simulated and offline boards are built from it and from what its RMK build keeps (already part of the profile), and a test opens a profile alone as a simulated board, as a new layout file and on every screen. More RMK keyboards (todo 49) then start with a profile.
- **Each capacity once:** S1 above.

**Cost:** L, M, M, S. **Items:** todo 71, 72, 73, 74 (S1).

## Without the screens

`src/test/headless.test.ts` runs on `withTestWorkbench` as a plain vitest test. What it shows:

- **Works today.**
  - It opens a simulated Glove80 and a layout file on its offline board.
  - It reads both as a Flow does (`describe`).
  - It runs an operation through Guard. A broken key is stopped without asking. Clearing every way to a layer is asked about, and the caller answers no and then yes, without a dialog (`guardOf` with an `ask`).
  - It sends in Draft: the keyboard changes on Send only.
  - It sends in Live: the change is written at once.
  - Undo works in both modes. In Live the keyboard follows; in Draft only what you want changes, until the next Send.
  - It runs a Flow through the same door, as one Undo step.
- **Not yet**, each an `it.fails` named after its item, turning red when that item is done:
  - Send overwrites a change made on the keyboard since (todo 68).
  - `setKey` takes a key pointing at a missing layer (todo 69).
  - Guard's refusal carries no findings (todo 69).
  - Draft and Live are switched only by a dispatch (todo 70).
  - Painted lights in Live never leave without the screen's timer (todo 70).
  - 18 operation inputs are of kind `value`, a shape nobody can read (todo 75).

So: everything a person does can be done without React, but only by wiring what `ui/Workbench.tsx` wires, and three things are wrong there that the screens hide.

### What WebMCP still needs

| Need | Today | Item |
|---|---|---|
| One workbench to open | The harness and `ui/Workbench.tsx` each wire one | 70 |
| Every write judged, Send that overwrites nothing unasked | Single edits unjudged; Send overwrites | 68, 69 |
| Tool descriptions | `catalog()` names and describes 33 operations; the io's own calls (a key, Undo, Send, Draft or Live, Discard, import, a Flow) have none | 75, 48 |
| Inputs as JSON Schema | `InputField` has no nesting; 18 inputs are `value` (`set_keys.keys`, `set_combos.combos`, `set_layer_lights.cells`, `set_rules.rules`, `add_behavior.value` …) | 75 |
| Guard answered without a dialog | Works for operations (`guardOf` with `ask`); a single edit and Send's overwrite question have no caller's answer | 69, 68 |
| Read-only queries | `describe` gives keys, layers, profiles and a combo count; not combos, tap patterns, forks, macros, lights, effects, rules, the draft (`draftGroups`), usage (`workbench/usage.ts`), key details (`workbench/key-report.ts`), battery or connection | 76 |
| Errors a caller can act on | A sentence and `guarded`; no reason (busy, unsupported, stopped, asked, conflict, link closed), no findings, not where the change went | 69 |

### What Flows still need

| Need | Today | Item |
|---|---|---|
| To read what they change | `$view` lacks combos, macros, lights and rules, so a Flow writes them blind | 76 |
| Inputs checked through their nesting | `checkInput` checks the top level only; a wrong key action fails late | 75 |
| A question answered when run without the screen | Refused; the Flows window passes the screen's judge | 69 |
| One environment | Built in `ui/flows/FlowsWindow.tsx` and in the harness | 70 |

Flows change only what you want (ADR 0025): they never Send or switch Draft and Live, and should not start to.

## Order

1. **Todo 68: Send asks nobody and overwrites nothing.** S. A correctness bug on any path without the screen; the test already shows it.
2. **Todo 69: Guard on every write, in `makeIo`; findings as data.** S–M. No caller may come before it; it also judges the default layer and encoders, which nothing judges today.
3. **Todo 70: One workbench without the screens.** M. The screens, the harness and later WebMCP open it; Draft and Live through `io.setLive`, Live's pause, the kept draft and notes through a storage the caller gives. With S5.
4. **Todo 74 S1 and S2.** S each. Capacities from capabilities; notes as one value.
5. **Todo 72: the wire-type seam.** M. Before the item records, which would otherwise import the package again. Done in #179.
6. **Todo 71: each keyboard item once.** L, in steps: the connect read as an image; one item (`autoMouseLayers`) as the pattern; the rest by group. Then S6.
7. **Todo 74 S3, S4, S7.** M, S, M.
8. **Todo 75, then 76.** M each, with todo 50's rows that they need.
9. **Todo 48: WebMCP behind a flag.** M. It is then a thin layer over the host, the catalog and the queries.
10. **Todo 73: each board once.** M. Before todo 49.
11. Any time, in parallel: todo 77 and 21 (the page), 78 and 22 (the simulation), 79 (the WASM), 42 (words).

**The first three PRs:** todo 68, todo 69, todo 70.

## Measurements (14 December 2026, `master` at `3462fed`; 2 cores, Node 22)

| | |
|---|---|
| Lines (non-test, without `src/test/` and the vendor) | `ui/` 26,380 (231 files); `model/` 9,398; `session/` 7,467; `workbench/` 4,086; `operations/` 3,021; `config/` 1,604; `sync/` 807; `domain/` 782; `capabilities/` 400; `layers/` 348; `firmware/` 225; total 55,425 |
| State | 28 fields, 50 action kinds |
| Wire package | imported by 85 files without tests (`model/` 30, `session/` 25, `operations/` 13, `workbench/` 9, `sync/` 4, others 4) |
| A new keyboard item | `autoMouseLayers` in 18 files without tests |
| Operations | 33 listed; 18 inputs of kind `value` |
| Tests | 298 files, 2,971 tests; 145 s wall, 50 s in tests; the 45 `*.click.test.tsx` files take 32 s of it; slowest `ui/clipboard/magic-clipboard.click.test.tsx` 3.3 s |
| `tsc -b` / `oxlint` / `vite build` | 18 s / 0.3 s (15 warnings, all `only-export-components`) / 1 s |
| CI | Checks on a pull request about 2.4 min; deploy about 2.2 min (the last 40 runs) |
| Bundle | main chunk 1,139 kB (342 kB gzip); WASM: `moergo_config_wasm` 1.91 MB, `rynk_wasm` 1.56 MB, jq 0.82 MB (worker) |
| Wording | 27 screens: 13 Uses, 10 Partly, 4 Plain |
| Session contract | 18 promises |

Measured as the evaluation says under "To measure again", and the wire-package count with `rg -l vendor/rynk-wasm src --glob '!*.test.*'`.
