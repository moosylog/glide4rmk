# Plan: the open architecture work

**Status:** Accepted. What is left of the reviewer's points (`docs/architecture-evaluation.md` says why); a step is removed here, and its todo item with it, in the pull request that does it. Where this page and the code differ, the code wins.

The aim behind every step: RMK and Rynk will keep changing and more boards will come, so each thing is defined once (a keyboard item, a board, a wire type, a capacity, a Guard rule, a domain type), and the workbench works the same with or without the screens, so WebMCP, Flows and the screens are three callers of one thing.

## Order

One PR per step, each from `master`.

| # | Step | Todo | Size | Why here |
|---|---|---|---|---|
| 1 | Cut the whole-suite time, second half (the whole suite 127 s after the first half; `t:related` on a core file 109 s, still most of it) | 101 | M | Every later step and every push pays it |
| 2 | One command for the measurements | 104 | S | Keeps this page cheap to refresh |
| 3 | The write-path guard over every file outside `session/` and `sync/` | 102 | S | Free today (nothing outside the two allowed parts writes); catches the first stray write |
| 4 | A property test for the write path | 103 | M | After the guard, so the test and the guard cover the same path |
| — | A real keyboard replayed (the recording, the replay and the round trip on a replay are done; left: a Glove80's own transcripts) | 78, with 22 | M | Independent of the rest; needs a Glove80 |

**The next PR:** todo 101 (the others in the table follow one per session; todo 78's "Left" line needs a Glove80).

## A real keyboard's answers, replayed (todo 78, with 22)

`session/contract.ts` runs on every simulated board in CI and on a real keyboard only by hand (`rynk:contract`); the browser smoke runs on the same simulation. A session wrapper (`session/record-session.ts`) records every request and answer of a contract run to a transcript, kept per board and firmware build in `src/session/transcripts/`; a session replays it (`session/replay-session.ts`), and the contract runs on it in CI (ADR 0091), so a simulation that answers differently fails. The round trip (`sync/round-trip.ts`, ADR 0093) runs on a kept transcript the same way. What is left is a Glove80's own transcripts of both (todo 78). Todo 22 stays the hand check on a Glove80; its findings become transcripts and todo items.
