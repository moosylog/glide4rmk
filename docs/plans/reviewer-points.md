# Plan: the open architecture work

**Status:** Accepted. What is left of the reviewer's points (`docs/architecture-evaluation.md` says why); a step is removed here, and its todo item with it, in the pull request that does it. Where this page and the code differ, the code wins.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule, a domain type), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## Order

One PR per step, each from `master`.

| # | Step | Todo | Size | Why here |
|---|---|---|---|---|
| — | A real keyboard replayed (the recording and the replay are done; left: a Glove80's transcript, the round trip on a replay) | 78, with 22 | M | Independent of the rest; needs a Glove80 |

**The next PR:** todo 78's "Left" line.

## A real keyboard's answers, replayed (todo 78, with 22)

`session/contract.ts` runs on every simulated board in CI and on a real keyboard only by hand (`rynk:contract`); the browser smoke runs on the same simulation. A session wrapper (`session/record-session.ts`) records every request and answer of a contract run to a transcript, kept per board and firmware build in `src/session/transcripts/`; a session replays it (`session/replay-session.ts`), and the contract runs on it in CI (ADR 0091), so a simulation that answers differently fails. What is left is a Glove80's own transcript and the round-trip tests on a replay (todo 78). Todo 22 stays the hand check on a Glove80; its findings become transcripts and todo items.
