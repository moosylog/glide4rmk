# 0085. One action for an edit of stored items, one for a read

**Status:** Accepted

## Context

The state had an action for each kind of draft edit (`keyStage`, `encoderStage`, `slotStage`) beside `wantSet`, which sets any stored items as you want them, and an action for each read that came back (`encoderLoaded`, `draftStored`, `realtimeStored`, `pointingReloaded`). The lighting and pointing edits (`paint`, `erase`, `draftReset`, `conditionalDraft`, `conditionalDraftReset`, `pointingDraftSet`, `pointingDraftReset`) were actions of their own too, each with a reducer case. Each new stored item meant a new action, a reducer case and an entry in the list of edits the dispatch guard knows. A Paint stroke was opened and closed by a screen dispatching `historyStroke`, so a screen dispatched something that changes the history (ADR 0018).

## Decision

- An edit of stored items is `wantSet` with the items; the io computes them (`workbench/io-keys.ts`, `io-settings.ts`) from the item records (ADR 0077), as `io-drafts.ts` does for most. `keyStage`, `encoderStage` and `slotStage` are gone, and so is the reducer's column count they needed.
- A read of stored items is `read` with the items; the base takes them (`withStored`), and what you want follows where you had not changed it. `encoderLoaded`, `draftStored`, `realtimeStored` and `pointingReloaded` are gone: the io turns an image it read into items with `readValues` (`workbench/draft/base.ts`). `wrote` says which items a send wrote before the read, now based on it (`draftStored`'s); `replaces` says which items' drafted value the read takes too (a pointing reload drops its draft; `workbench/pointing-reload.ts`).
- The lighting and pointing edits are `wantSet` too: a layer's lights are the item `lighting` with its cells (`paintEdit`, `layerLightsEdit` in `workbench/lighting-drafts.ts`), the rules the item `rules`, pointing the item `pointing`; `io-drafts.ts` computes them, and discarding a group or resetting rules and pointing sets the items to the base's values. A `wantSet` of such an item clears the lighting or pointing error a failed write left, as the old actions did.
- The lighting state read after a send or a realtime write (`lightingStateSet`) is a report, not an edit: it is the part `state` of `reported` (ADR 0032), so it is no step of the history. `reduce-settings.ts` is gone with its three cases; `reduce-lighting.ts` keeps the try-out lights and the zone hover.
- A Paint stroke is opened and closed by the io (`io.beginStroke`, `io.endStroke`, `workbench/io-drafts.ts`). The screen only says when the pointer goes down and up (`ui/draft/useHistory.ts`); `historyStroke` is an io-only action beside `linkMode` (`src/architecture/dispatching.ts`).

## Consequences

Eleven action kinds fewer and one report part new; a new stored item adds none, and a test makes a lighting edit with `paintAction` (`src/test/state.ts`). A screen can no longer change the history.
