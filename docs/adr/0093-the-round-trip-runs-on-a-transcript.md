# 0093. The round trip runs on a transcript

**Status:** Accepted

**History:** Accepted. Todo 78 (second part); builds on ADR 0012 (the write path) and 0091 (a contract run is a transcript).

## Context

ADR 0091 made a contract run replayable. The write path itself (read the image, plan the difference, write, read back) was still checked only against simulated boards, which answer from the same code that wrote.

## Decision

- **One run of the round trip.** `runRoundTrip` (`sync/round-trip.ts`) reads the image, changes the first key of the first layer, plans, writes with `syncTo`, checks the read-back holds the key, then puts it back. It uses only the session interface, so it runs on a simulated board, on a keyboard and on a replay.
- **A run is recorded like the contract.** `recordRun` (`session/record-session.ts`) records any run on a session; `recordContract` is one use of it.
- **The kept round trip** is `src/session/transcripts/glove80-simulated-round-trip.json`, checked by `sync/round-trip.test.ts`: it fails when the simulated Glove80 answers differently, when the write path asks for other rows or reads in another order, and when a read-back does not hold what was written. Refresh on purpose with `UPDATE_TRANSCRIPTS=1`. A transcript from a real keyboard is added next to it.

## Consequences

- A change to how the write path reads or writes changes the transcript: refresh it, and record a real one again.
- The real Glove80's round trip still needs the keyboard (todo 78).
