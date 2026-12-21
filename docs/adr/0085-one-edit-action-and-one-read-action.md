# 0085. One action for an edit of stored items, one for a read

**Status:** Accepted

## Context

The state had an action for each kind of draft edit (`keyStage`, `encoderStage`, `slotStage`) beside `wantSet`, which sets any stored items as you want them, and an action for each read that came back (`encoderLoaded`, `draftStored`, `realtimeStored`, `pointingReloaded`). Each new stored item meant a new action, a reducer case and an entry in the list of edits the dispatch guard knows. A Paint stroke was opened and closed by a screen dispatching `historyStroke`, so a screen dispatched something that changes the history (ADR 0018).

## Decision

- An edit of stored items is `wantSet` with the items; the io computes them (`workbench/io-keys.ts`, `io-settings.ts`) from the item records (ADR 0077), as `io-drafts.ts` does for most. `keyStage`, `encoderStage` and `slotStage` are gone, and so is the reducer's column count they needed.
- A read of stored items is `read` with the items; the base takes them (`withStored`). `encoderLoaded` is the first to go through it; the other reads follow in the steps of todo 74.
- A Paint stroke is opened and closed by the io (`io.beginStroke`, `io.endStroke`, `workbench/io-drafts.ts`). The screen only says when the pointer goes down and up (`ui/draft/useHistory.ts`); `historyStroke` is an io-only action beside `linkMode` (`src/architecture/dispatching.ts`).

## Consequences

Three action kinds fewer and one new; a new stored item adds none. A screen can no longer change the history.
