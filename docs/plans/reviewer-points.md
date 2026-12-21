# Plan: the open architecture work

**Status:** Accepted. What is left of the reviewer's points (`docs/architecture-evaluation.md` says why); a step is removed here, and its todo item with it, in the pull request that does it. Where this page and the code differ, the code wins.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule, a domain type), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## Order

One PR per step, each from `master`.

| # | Step | Todo | Size | Why here |
|---|---|---|---|---|
| 1 | Each board once | 73 | M | Before todo 49 |
| 2 | WebMCP behind a flag | 48 | M | A thin layer over the host, the catalog and the queries |
| — | A real keyboard replayed | 78, with 22 | M | Independent of the rest; needs a Glove80 |

**The next PR:** todo 73.

## Each board once (todo 73)

**Where it stands.** A board is its profile (`model/boards/`), its simulated board (`session/mock/glove80.ts`, with tables of its own; the one file the size rule still exempts) and its offline board (`session/offline/go60.ts` borrows the Glove80's simulated board).

**What fixing it means.** The profile is the one source; the simulated and offline boards are built from it and from what its RMK build keeps (already in the profile), `session/mock/glove80.ts` leaves the size list, and a test opens a profile alone as a simulated board, as a new layout and on every screen. More RMK keyboards (todo 49) then start with a profile.

## WebMCP behind a flag (todo 48)

A thin layer over the host, `catalog()` (`workbench/calls.ts`) and the queries (`workbench/queries.ts`), behind a flag. Flows change only what you want (ADR 0025): they never Send or switch Draft and Live, and should not start to.

## A real keyboard's answers, replayed (todo 78, with 22)

`session/contract.ts` runs on every simulated board in CI and on a real keyboard only by hand (`rynk:contract`); the browser smoke runs on the same simulation. A session wrapper records every request and answer of a contract run to a transcript, kept per board and firmware build; a session replays it, and the contract and the round-trip tests run on it in CI, so a simulation that answers differently fails. Todo 22 stays the hand check on a Glove80; its findings become transcripts and todo items.
