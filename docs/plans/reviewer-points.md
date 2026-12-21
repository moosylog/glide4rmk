# Plan: the open architecture work

**Status:** Accepted. What is left of the reviewer's points (`docs/architecture-evaluation.md` says why); a step is removed here, and its todo item with it, in the pull request that does it. Where this page and the code differ, the code wins.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule, a domain type), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## Order

One PR per step, each from `master`.

| # | Step | Todo | Size | Why here |
|---|---|---|---|---|
| 1 | The one-kind draft edits into `wantSet`; a Paint stroke through the io; one `read` action | 74 S6 | M | The item records now say what an item is |
| 2 | `view`; screens dispatch only it | 74 S7 | M | Strikes 74; after S6 |
| 3 | `model/` the bottom layer | 83 | M | After S6 and S7, which reshape `model/workbench-state.ts` |
| 4 | Each board once | 73 | M | Before todo 49 |
| 5 | WebMCP behind a flag | 48 | M | A thin layer over the host, the catalog and the queries |
| — | A real keyboard replayed | 78, with 22 | M | Independent of the rest; needs a Glove80 |

**The next PR:** todo 74 S6 (deferred on 15 December 2026 until WebMCP's readiness; that readiness is done, so it can go first).

## State shape: S6 and S7 (todo 74)

**Where it stands.** The state is the layout (`base`, `want`, `basedOn`, `history`), `notes`, `reports`, `link` and, still flat, the screen's `mode`, `uiLayer`, `selection` and `hoverLeds` (`model/workbench-state.ts`). The target:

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

| Step | Moves |
|---|---|
| S6 | The draft edits of one item kind each (`keyStage`, `encoderStage`, `slotStage`, `paint`, `erase`, `draftReset`, `conditionalDraft`, `conditionalDraftReset`, `pointingDraftSet`, `pointingDraftReset`, `lightingStateSet`) become `wantSet`, the io computing the items as `workbench/io-drafts.ts` does for most, through the item records; a Paint stroke is opened and closed by the io (`io.beginStroke`, `endStroke`) instead of `historyStroke` from `ui/draft/useHistory.ts`; the four reads (`draftStored`, `realtimeStored`, `pointingReloaded`, `encoderLoaded`) become one `read`. |
| S7 | `mode`, `uiLayer`, `selection`, `hoverLeds` become `view`, `mode` and `uiLayer` one `show`; the side panel's busy message (`ui/sidepanel/SidePanel.tsx`) and the Bluetooth card's report (`ui/device/BleCard.tsx`) go through `io`, so the dispatching test says in one line that a screen dispatches only `view`. |

`testState` (`src/test/state.ts`) takes each in one edit. Done when about 20 action kinds are left.

## `model/` as the bottom layer (todo 83)

**Where it stands.** Files in `model/` import the layer metadata, the lighting topology, the runtime rules and other domain types from `session/types.ts`, and `model/workbench-state.ts` and `model/history.ts` import image and patch types from `sync/`. So the session interface's types reach pure code, and the boundary test has no rule for `model/`.

**What fixing it means.** The domain types `model/` uses move to `model/` (the session imports them from there, as it already takes the wire types through `model/wire.ts`); the workbench's own types (`model/workbench-state.ts`, the self-described interim home) move to `workbench/`, which may import `sync/`; `model/history.ts`'s patch type comes from the pure `sync/patch` or moves too. A boundary rule (`src/architecture/boundaries.ts`) then says `model/` imports only `model/` and the wire seam, with an empty baseline.

## Each board once (todo 73)

**Where it stands.** A board is its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, with tables of its own; the one file the size rule still exempts) and its offline board (`session/offline/go60.ts` borrows the Glove80's simulated board).

**What fixing it means.** The profile is the one source; the simulated and offline boards are built from it and from what its RMK build keeps (already in the profile), `session/mock/glove80.ts` leaves the size list, and a test opens a profile alone as a simulated board, as a new layout and on every screen. More RMK keyboards (todo 49) then start with a profile.

## WebMCP behind a flag (todo 48)

A thin layer over the host, `catalog()` (`workbench/calls.ts`) and the queries (`workbench/queries.ts`), behind a flag. Flows change only what you want (ADR 0025): they never Send or switch Draft and Live, and should not start to.

## A real keyboard's answers, replayed (todo 78, with 22)

`session/contract.ts` runs on every simulated board in CI and on a real keyboard only by hand (`rynk:contract`); the browser smoke runs on the same simulation. A session wrapper records every request and answer of a contract run to a transcript, kept per board and firmware build; a session replays it, and the contract and the round-trip tests run on it in CI, so a simulation that answers differently fails. Todo 22 stays the hand check on a Glove80; its findings become transcripts and todo items.
