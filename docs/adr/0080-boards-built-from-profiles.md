# 0080. Boards built from their profiles

**Status:** Proposed

**History:** Proposed for todo 73; waits on the question below before any code.

## Context

A board is defined three times (todo 73): its profile (`src/model/boards/`), a simulated board with tables of its own (`src/session/mock/glove80.ts`, over the size limit) and an offline board whose template is a simulated one (`src/session/offline/board.ts`; the Go60's spreads the simulated Glove80 and overrides its numbers, `offline/go60.ts`). The profile holds identity, matrix, labels, geometry, key groups, add-ons, the Magic layer and three numbers of the RMK build (`build`: Bluetooth profiles, scene cells, scene lights). The keys' LEDs and halves are board tables (`GLOVE80_BOARD_KEYS`, `GO60_KEYS`) that the simulated and offline boards read directly; the capacities are the simulated Glove80's.

Built from what its RMK build keeps, the boards' numbers change. moergo-rmk's `crates/glove80-rmk/keyboard.toml` and `crates/go60-rmk/keyboard.toml` (at the flake's pin) both keep:

| | RMK build | simulated Glove80 | offline Glove80 | offline Go60 |
|---|---|---|---|---|
| tap patterns (`max_morses`) | 64 | 16 | 16 | 64 |
| combos | 32 | 32 | 32 | 32 |
| macro space (bytes) | 256 (RMK's default, kept on purpose) | 512 | 512 | 512 |
| layers | 16 | 4 | the file's | the file's |

An offline Glove80 file with more than 16 tap patterns loses the rest today (`buildSlots`, `session/mock/tables.ts`): v5.2 Bilateral needs 59.

## The open question

Which numbers do the simulated and offline boards take?

- **A. The build's, from the profile.** `build` grows to what the RMK build keeps (tap patterns, combos, forks, macros and their space, layers, halves, LEDs per half, the effect pack); the simulated and offline boards are one builder over the profile, with the simulated Glove80's demo state (its seeded combos, lights and rules) on top. A person would notice: an offline Glove80 holds 64 tap patterns (a fix); both offline boards hold 256 bytes of macros, not 512 (a file between the two is refused where it opened before); the simulated Glove80 has 16 layers unless its demo keeps four. Tests that count on today's numbers change with it.
- **B. Today's numbers, kept as the simulator's own.** The profile gives the board (keys, LEDs, halves, zones, add-ons, Bluetooth, scene limits); the capacities stay in `session/`, the Go60's 64 tap patterns beside the Glove80's 16. Nothing a person sees changes, but a board is still not defined once, and a number in `session/` disagrees with the firmware it simulates.

Recommended: A, in its own PR that says what changes for a person, with the simulated Glove80 keeping four layers as demo state.

## Consequences

Either way, adding a board today takes, besides its profile: its own tables in `model/boards/` (keys and LEDs, geometry, key groups, add-ons, Magic layer, new layout), a simulated `BoardSpec` in `session/mock/` and an entry in the offline templates (`session/offline/board.ts`, with `MoErgoBoard` in `model/boards/transfer.ts`), and its id in `src/architecture/board-facts.ts`. After A, the simulated and offline boards are no longer among them.

## Kept true by

Nothing yet: this records a question.
