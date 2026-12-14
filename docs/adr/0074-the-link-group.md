# 0074. The link: how a workbench reaches the keyboard

**Status:** Accepted

**History:** Accepted; amends 0032 and 0070. Step S5 of todo 74 (`docs/plans/reviewer-points.md`).

## Context

Three top-level state fields said how the workbench reaches the keyboard, each on its own: `batchMode` (Draft or Live, a boolean), `busy` (what is being written, ADR 0070) and `tryOut` (the try-out lights waiting for the overlay). Twenty files read `state.batchMode` directly. Its action, `batchMode`, was dispatched only by `io.setLive` since #174, but nothing kept a screen from dispatching it again and so skipping the check that the draft is empty before Live.

## Decision

- **One group, `state.link`** (`model/link-state.ts`): `mode: "draft" | "live"`, `busy: BusyFlags` and `tryOut`. Never drafted, never sent, outside the history.
- **Read through selectors, never the path:** `inDraft(state)`, `busyOf(state)` (`model/busy-state.ts`) and `tryOutOf(state)`; reducers change it through `withLink` and `withBusy`.
- **`batchMode` becomes `linkMode`** with the mode it switches to. Only `io.setLive` dispatches it; the dispatching guard (`src/architecture/dispatching.ts`, `IO_ONLY_ACTIONS`) fails on a screen that does, without a baseline.
- **Tests** give `link: { mode, busy, tryOut }`; `testState` merges the busy flags and try-out lights field by field.

## Alternatives

- Keep `batchMode` as a boolean inside `link`: a reader still has to know that true means Draft; the mode's name says it.
- A screen could still dispatch `linkMode` with a baseline entry: the check that the draft is empty lives in `io.setLive`, so a dispatch beside it is a bug, not a debt.

## Consequences

- The state goes from 13 top-level fields to 11; the action kinds stay at 34.
- A new way of reaching the keyboard (a second link, a replayed one) has one place to say how it is reached.

## Kept true by

`src/architecture/dispatching.test.ts`, `src/model/busy-state.test.ts`, `src/workbench/workbench.test.ts`
