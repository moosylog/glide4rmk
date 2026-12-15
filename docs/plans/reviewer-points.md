# Plan: what a critical reviewer would raise (todo 57)

**Status:** Accepted (read 14 December 2026, #170); checked again against the code on `master` at `f20a099` (14 December 2026, after #171–#190), not against `architecture-evaluation.md`. Where that page, `ARCHITECTURE.md` or `AGENTS.md` says otherwise, the code wins and this page says so. The numbers are in the evaluation's dated section only.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule, a domain type), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## In short

Done since the plan was read (#171–#189): Send asks nobody and overwrites nothing (todo 68, #171); Guard on every key, slot, encoder, default-layer and history write in `makeIo`, its answer as data (todo 69, #173); one workbench without the screens (todo 70, #174; todo 81, #180); every refusal with a reason and every change with where it went (todo 80, #181); one seam for the wire types (todo 72, #179); the state's first five groups (todo 74 S1–S5, #175–#178, #182); the connect read as an image and a record per part stored whole (todo 71, #183, #185–#189). Before that, the chunk was split (todo 21, #160) and every screen's words put in the table (todo 42, #167).

Left, in this order, one PR per step (see [Order](#order)); the draft-only edits through Guard and the busy check (todo 82) are done (#192):

1. The items named by index as records, in three steps (todo 71).
2. The state's last two groups (todo 74 S6, S7): deferred (15 December 2026), WebMCP's readiness first.
3. `model/` as the bottom layer (todo 83): deferred (15 December 2026), with S6 and S7.
4. What a caller reads and calls: inputs as JSON Schema (todo 75), read-only queries (todo 76), then WebMCP (todo 48: deferred, 15 December 2026; 75 and 76 make the workbench ready for it).
5. Each board once (todo 73), before more boards (todo 49).
6. Any time: the converter only for files (todo 77), the WASM from a release (todo 79), a real keyboard replayed (todo 78, with 22).

## What the code says that the pages did not

Fixed in this PR, as the code shows:

- **Guard's io wrapper.** The evaluation's idea 4 said every key and slot write passes `ui/guard/guardIo.ts`; since #173 `makeIo` judges them itself (`workbench/guard-io.ts`) and `ui/guard/guardIo.ts` only gives the voice.
- **The draft-only edits are not judged.** `ARCHITECTURE.md` says the io judges every write. `workbench/io-drafts.ts` (Paint, erase, a layer's lights, rules, pointing, discarding a group, restoring a kept draft) and the lighting controls in Draft (`workbench/io-lighting.ts`, through the io's `draft`) ask no judge and are not refused while Send runs. Now point 12 and todo 82.
- **The topic subscriptions** moved from `ui/Workbench.tsx` to the host (`workbench/host.ts`, #174); the evaluation's idea 2 still placed them on the screen.
- **Wording (point 7) and the chunk (point 9)** were settled by #167 and #160 before this plan was written; the evaluation and this plan still listed them as open. What is left of point 9 is the WASM, which is todo 77.
- **`model/` and `session/`.** The evaluation's idea 5 counted fewer files in `model/` taking types from `session/` than there are now, and none from `sync/`; `model/workbench-state.ts` calls itself an interim home. Now point 14 and todo 83.
- **Direct session calls.** The evaluation's count of the io's session calls included the io's tests; the dated section now gives both.
- **The session contract** has 17 promises (`SESSION_CONTRACT`), not 18.
- **The headless test** has one `it.fails` left (todo 75); the five others pass since #171, #173 and #174.

## The points

Each: what is still true on `master`, what has been settled (by which PR), what fixing the rest means, its cost and its todo item. Points 5, 6, 7, 8, 9 and 10 are settled; their record is in the evaluation.

### 1. State shape — S1–S5 settled (#175–#178, #182); S6, S7 open

**Still true.** The state is the layout (`base`, `want`, `basedOn`, `history`), `notes`, `reports`, `link` and, still flat, the screen's `mode`, `uiLayer`, `selection` and `hoverLeds` (`model/workbench-state.ts`). The draft edits of one item kind each (`keyStage`, `encoderStage`, `slotStage`, `paint`, `erase`, `draftReset`, `conditionalDraft`, `conditionalDraftReset`, `pointingDraftSet`, `pointingDraftReset`, `lightingStateSet`) sit beside the general `wantSet`; four actions say a read came back (`draftStored`, `realtimeStored`, `pointingReloaded`, `encoderLoaded`). Two screens dispatch state that is not theirs: `ui/sidepanel/SidePanel.tsx` a `busy` message, `ui/device/BleCard.tsx` a `reported` connection.

**What fixing it means.** The target, unchanged:

```ts
interface WorkbenchState {
  base: KeyboardImage; want: KeyboardImage;          // the layout (ADR 0018, 0058)
  basedOn: readonly { item: SyncItem; value: unknown }[];
  history: History;
  notes: LayoutNotes;                                  // beside the keys, never sent
  reports: Reports;                                    // what the keyboard said (ADR 0069)
  link: Link;                                          // Draft or Live, busy, try-out (ADR 0070, 0074)
  view: { section: Mode; layer: number; selection: Selection | null; hoverLeds: number[] | null };
}
```

| Step | Moves | Size | Todo |
|---|---|---|---|
| S6 | The one-kind draft edits → `wantSet`, the io computing the items as `workbench/io-drafts.ts` does for most (it then reads the item records of todo 71); a Paint stroke opened and closed by the io (`io.beginStroke`, `endStroke`) instead of `historyStroke` from `ui/draft/useHistory.ts`; the four reads → one `read` | M | 74 |
| S7 | `mode`, `uiLayer`, `selection`, `hoverLeds` → `view`, `mode` and `uiLayer` → one `show`; the side panel's busy message and the Bluetooth card's report go through `io`, so the dispatching test says in one line that a screen dispatches only `view` | M | 74 |

S6 after todo 71's steps (the records say what an item is), S7 after S6. `testState` (`src/test/state.ts`) takes each in one edit.

### 2. `ui/` is half the code — what a caller needed first has left

**Settled:** the host (#174), Guard in `makeIo` (#173), the kept draft, notes and Flow environment (#180), where a change went (#181), key addresses, layer kinds and the action catalog (#158). The GLIDE ports (#158–#167) put their logic in `workbench/` (`layout-check.ts`, `row-reports.ts`) and their words and windows in `ui/`, which is why the share did not drop.

**Still true, and where each goes:**

| File | What it does | Where it goes | Todo |
|---|---|---|---|
| `ui/keymap/pickSearch.ts` | Finds keys, layers and behaviors by name | A query in `operations/` or `workbench/`; the tiles stay | 76 |
| `ui/device/`, `ui/matrix-poll.ts` | The screens' own session reads (matrix, peripheral status, automatic switching, split latency) | Read-only queries through the io | 76 |
| `ui/draft/useHistory.ts` | A Paint stroke is one Undo step (`historyStroke`) | `io.beginStroke`/`endStroke` | 74 S6 |
| `ui/live/characters.ts`, `ui/locale.ts` | What character a key types in an OS layout | `model/` when todo 35 needs it | 35 |

The rest is presentation, gestures over `model/` and the io, or words, each saying so in its header (todo 50, #158). The measure is that no row is needed by a caller without the screens before its item; the share of `ui/` is not the measure.

### 3. The simulated board is a second firmware — open

**Still true.** `session/contract.ts` runs on every simulated board in CI and on a real keyboard only by hand (`rynk:contract`); the browser smoke runs on the same simulation; nothing in CI has seen a real keyboard's answers. **Settled in part** by #98, #103, #126.

**What fixing it means.** A session wrapper that records every request and answer of a contract run to a transcript, kept per board and firmware build; a session that replays it, on which the contract and the round-trip tests run in CI; a simulation that answers differently fails. Todo 22 stays the hand check; its findings become transcripts. **Cost:** M. **Items:** 78, with 22.

### 4. The vendored WASM — the seam settled (#179); the load and the source open

**Still true.** Both clients are built by Nix from the flake (ADR 0033) and copied from `ci/vendor-wasm-out` by `scripts/setup-session.sh`; this session's matched the flake. The first chunk asks for both; the converter only for a macro's byte size (`model/macros.ts`) and a build's name (`session/build-identity.ts`).

**What fixing it means.**

- The converter loads when a file is opened or saved (todo 77): a macro's size from a small pure function or Rynk's own count, the build name from `rynk-wasm`; a test says the keyboard path does not import it. **S.**
- The clients from a release (todo 79): CI publishes them as release assets named by `WASM_KEY`; the setup takes them from there and keeps the branch as the fallback. **S.**

### 11. Each keyboard item once — done (#183, #185–#189, #193–#195)

**Done.** Every kind of stored item is one record (`ITEM_RECORDS`, ADR 0076, 0077): the whole parts (#185–#189), the items tied to a layer (#193), the per-index tables and the lighting controls' file place (#194), and the keys, encoders and slots, with the whole-row rule as the key record's plan (#195). `SyncItem` and `SyncStep` are the records' items and steps; the item list, the planner, the writer, Review & send, both layer rewrites and the file code have no case of their own (`src/architecture/item-records.test.ts`). The records name their capability by its id; the schemas come with todo 75. An indexed item's read is still in `readImage` (not part of this point).

**What fixing it means.** A second record shape, for an item addressed by an index: how its index is named and listed, compared, planned (a run of keys by whole row, one layer's scene cells, one slot), written, rewritten for a layer move, counted in Review & send and kept in a file; the plumbing then switches on record kinds only, and `item-records.test.ts` covers the indexed kinds too. The record's capability becomes a capability id (`capabilities/types.ts`), so `read.asked` goes.

| Step | Items | Size |
|---|---|---|
| ~~71a~~ | ~~The indexed record shape, with the items tied to a layer: `layerMetadata`, `lighting`, `defaultLayer`; the capability as an id~~ #193 | M |
| ~~71b~~ | ~~The per-index tables: `morseProfile`, `effectParam`; the lighting controls' file place in their record~~ #194 | M |
| ~~71c~~ | ~~`key`, `encoder`, `slot`: the planner's runs and the whole-row rule (ADR 0012) as the key record's plan; todo 71 struck~~ #195 | M |

**Items:** 71. The schema per record comes with todo 75, which reads it.

### 12. The draft-only edits skip Guard and the busy check — done (#192)

**Still true.** `workbench/io-drafts.ts` dispatches Paint, erase, a layer's lights, the rules and pointing being edited, a group's discard and a kept draft's restore without the judge, and without the `batchBusy` check every other edit has (`SENDING`). The lighting controls in Draft go through the io's `draft`, which checks busy but asks no judge. Guard has no lighting or pointing rule, so today only a discard or a restore can leave a broken reference, which Send's check stops later rather than when it is made.

**What fixing it means.** Each of these io calls is judged as `judgeValues` judges a key (one path: compute the values, judge, then set them), and refused with `SENDING` while Send runs; `ARCHITECTURE.md`'s "the io judges every write" is then true without exception, and a test in `src/architecture/` or the headless test says so (a discard that would break a key is asked about, or refused with findings with nobody to ask). **Cost:** S. **Items:** 82.

**Done (#192).** One path, `judgedEdit` (`workbench/guard-io.ts`): refused with `SENDING` while Send runs, what the reducer would make of the edit judged by the io's judge, then the edit made. The draft-only edits in `workbench/io-drafts.ts` and the io's `draft` (the lighting controls, behavior timing and the default layer in Draft) go through it. Dropping the whole draft is refused while Send runs but not judged: it goes back to what the keyboard holds, and a stop there would leave a draft that cannot be dropped. Tests: `workbench/io-drafts.test.ts` (a discard that cuts a layer off is refused with findings with nobody to ask, asked through a voice; every draft edit refused while Send runs) and `ui/draft/ReviewWindow.click.test.tsx` (Review & send asks before that discard).

### 13. A board is defined three times — open

**Still true.** A board is its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, with tables of its own; the one file the size rule still exempts) and its offline board (`session/offline/go60.ts` borrows the Glove80's simulated board).

**What fixing it means.** The profile is the one source; the simulated and offline boards are built from it and from what its RMK build keeps (already in the profile), `session/mock/glove80.ts` leaves the size list, and a test opens a profile alone as a simulated board, as a new layout and on every screen. More RMK keyboards (todo 49) then start with a profile. **Cost:** M. **Items:** 73.

### 14. `model/` is not the bottom layer — open (new)

**Still true.** Files in `model/` import the layer metadata, the lighting topology, the runtime rules and other domain types from `session/types.ts`, and `model/workbench-state.ts` and `model/history.ts` import image and patch types from `sync/`. So the session interface's types reach pure code, and the boundary test has no rule for `model/`.

**What fixing it means.** The domain types `model/` uses move to `model/` (the session imports them from there, as it already takes the wire types through `model/wire.ts`); the workbench's own types (`model/workbench-state.ts`, the self-described interim home) move to `workbench/`, which may import `sync/`; `model/history.ts`'s patch type comes from the pure `sync/patch` or moves too. A boundary rule then says `model/` imports only `model/` and the wire seam, with an empty baseline. **Cost:** M. **Items:** 83 (new).

### 15. A caller without the screens cannot read what it changes — open

**Still true.** `src/test/headless.test.ts` has one `it.fails` left: operation inputs of kind `value` (`set_keys.keys`, `set_combos.combos`, `set_layer_lights.cells`, `set_rules.rules`, `add_behavior.value` …), which `checkInput` checks at the top level only. `describe` (`operations/describe.ts`) gives keys, layers and profiles and a combo count; not combos, tap patterns, forks, macros, lights, effects, rules, the draft (`draftGroups`), usage (`workbench/usage.ts`), key details (`workbench/key-report.ts`), battery or connection. The io's own calls (a key, Undo, Send, Draft or Live, Discard, import, a Flow) have no description.

**What fixing it means.**

- Todo 75: every input has a schema from one source (the item records of todo 71 for what they hold, `model/action-catalog.ts` for actions), `catalog()` gives it as JSON Schema with the io's own calls beside the operations, and input is checked through its nesting; the last `it.fails` passes as `it`. **M.**
- Todo 76: one list of named read-only queries, each with a description and a schema, read by Flows' `$view` and by WebMCP; `ui/keymap/pickSearch.ts` and the device reads among them (point 2). **M.**
- Todo 48: WebMCP behind a flag, a thin layer over the host, the catalog and the queries. **M.**

Flows change only what you want (ADR 0025): they never Send or switch Draft and Live, and should not start to.

## Order

One PR per step, each from `master`.

| # | Step | Todo | Size | Why here |
|---|---|---|---|---|
| 1 | ~~The draft-only edits judged and refused while sending~~ #192 | 82 | S | Makes "every write is judged" true before anything else builds on it |
| 2 | ~~Indexed records: items tied to a layer; capability as an id~~ #193 | 71a | M | The record shape the next two follow |
| 3 | ~~Indexed records: morse profiles, effect parameters; the lighting controls' file place~~ #194 | 71b | M | |
| 4 | ~~Indexed records: keys, encoders, slots~~ #195 | 71c | M | Strikes 71 |
| 5 | One-kind draft edits → `wantSet`; strokes through the io; one `read` | 74 S6 | M | Needs the records. Deferred (15 December 2026) |
| 6 | `view`; screens dispatch only it | 74 S7 | M | Strikes 74. Deferred (15 December 2026) |
| 7 | `model/` the bottom layer | 83 | M | After S6 and S7, which reshape `model/workbench-state.ts`. Deferred (15 December 2026) |
| 8 | Inputs as JSON Schema | 75 | M | Reads the records' schemas |
| 9 | Read-only queries | 76 | M | Reads `reports` and the records |
| 10 | WebMCP behind a flag | 48 | M | A thin layer once 75 and 76 are in. Deferred (15 December 2026) |
| 11 | Each board once | 73 | M | Before todo 49 |
| — | Any time, in parallel: the converter only for files (77, S); the WASM from a release (79, S); a real keyboard replayed (78, M, with 22) | | | Independent of the rest |

**The next PR:** todo 74 S6.
