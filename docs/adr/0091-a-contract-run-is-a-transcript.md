# 0091. A contract run is a transcript

**Status:** Accepted

**History:** Accepted. Todo 78 (first part); builds on ADR 0002 (the contract) and 0029 (the test harness).

## Context

The session contract (`session/contract.ts`) runs on every simulated board in CI and on a real keyboard only by hand. Nothing in CI has seen what a real keyboard answers, so the simulated board is checked against itself.

## Decision

- **A wrapper records.** `recordSession` wraps any `RynkSession` and keeps each request (its method path and arguments) and its answer or failure, as JSON, in order. An answer JSON cannot hold fails the recording rather than replaying as something else. `recordContract` runs the contract through it. On a real keyboard, `rynkRecord()` does this by hand, behind the same flag as `rynkContract()`.
- **A session replays.** `replaySession` answers from a transcript, in the order recorded; a request that is not the next one fails with both. A failure comes back as the session layer's own error (`SessionError` with its code), so `isUnsupportedError` and `Busy` handling read it as they read a keyboard's.
- **A transcript is a file.** `src/session/transcripts/`, one call per line, with the board, the firmware label, the session `kind` and whether the run wrote. The contract runs on each in CI. The kept one is the simulated Glove80's: it fails when the simulation answers differently, and is refreshed on purpose (`UPDATE_TRANSCRIPTS=1`). A transcript recorded on a keyboard replaces nothing: it is added next to it.

## Alternatives

- Replaying by request, not by order: the contract's writes then read back, so the same read answers twice; order keeps that without a model of the keyboard.
- A recorded layer under the transports (bytes on the wire): it ties the files to the wire format and to one transport; the session is what the rest of the app speaks.

## Consequences

- The first real transcript needs a Glove80 (todo 78); until then the guard is the simulation against its own earlier answers.
- A change to what the contract asks changes every transcript: refresh them, and a real one is recorded again.
- The round trip through `sync/` on a replay is not yet checked (todo 78).
