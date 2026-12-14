# 0070. The busy flags changed by one action

**Status:** Accepted

**History:** Accepted; amends 0032. Step S4 of todo 74 (`docs/plans/reviewer-points.md`).

## Context

ADR 0032 grouped the busy and error flags as `state.busy`, but nine action kinds still set them, one per moment of one kind of write (`batchApplyStart`, `sendProgress`, `batchApplyDone`, `layerOperationStart`, `layerOperationDone`, `layerOperationError`, `lightingBusy`, `pointingWriteStart`, `pointingWriteErr`), each a reducer case that set two or three flags. A new kind of write would have added three more.

## Decision

- **One action, `busy`, with the flags that changed** (`Partial<BusyFlags>`); the reducer sets them through `withBusy`.
- **Each kind of write's flags are defined once,** in `model/busy-state.ts`: `started(kind)` (busy, its last error cleared) and `finished(kind, error)` (not busy, why it failed or null), for `batch`, `layer`, `lighting` and `pointing`; a send's progress clears with its start and finish. Send's progress itself is `{ sendProgress }`.
- **A layer operation clears the selection** with its own `select` action before it starts, which the old start action did on the side.

## Alternatives

- `busy` with a kind and a phase (`{ kind: "layer", phase: "start" }`): the reducer would map phases to flags again, which `started`/`finished` already say in one place.

## Consequences

- The state's actions go from 42 kinds to 34; a new kind of write is a `BusyKind` and its two flags.

## Kept true by

`src/model/busy-state.test.ts`
