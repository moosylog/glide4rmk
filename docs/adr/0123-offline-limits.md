# 0123. Offline limits are a keyboard's last report, or the profile's

**Status:** Accepted

## Context

Files were held to numbers written into the simulated board (macro bytes, forks) and into each profile, several of which were not what the standard firmware keeps.

## Decision

- **A connected keyboard shows only what it reports over Rynk.**
- **A profile states every limit of its standard firmware** (`build`, `BoardBuild`): all are required, so a new board cannot forget one, and the simulated and offline boards take them from there alone.
- **Offline and new files use the limits a keyboard of the same board last reported** (`model/boards/limits.ts`, kept per board by `ui/kept-limits.ts`), else the profile's. The screen says which. A simulated board or a file keeps none.
- A file that holds more than its limits still opens with everything in it.

## Consequences

- With the standard firmware's 8 forks and 16 hold-trigger keys, the number row's "Shift for numbers" and the other hand's keys on a Glove80 do not fit; both say so. A keyboard that reports more gets more.

## Kept true by

`src/model/boards/limits.test.ts`, `src/ui/kept-limits.click.test.tsx`, `src/session/mock/from-profile.test.ts`
