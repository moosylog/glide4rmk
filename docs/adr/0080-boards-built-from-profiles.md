# 0080. Boards built from their profiles

**Status:** Proposed

**History:** Proposed for todo 73; waits on the question below before any code. Option A chosen (15 December 2026); held at the questions under Still open before any code.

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

## Still open

Read in full at the flake's pin, the build differs from today's boards in more than the table above. Any setting `keyboard.toml` leaves out takes RMK's default (`RmkConstantsConfig::default`, `rmk-config/src/lib.rs` at rmk `9d0d1e7`):

| | RMK build | simulated Glove80 | offline boards |
|---|---|---|---|
| forks (`max_forks`, not set: default) | 8 | 16 | 16 |
| tap-hold profiles (`max_morse_profiles`, default) | 16 | 8 | 16 or the file's |
| hold-trigger keys (`max_hold_trigger_key_positions`, default) | 16 | 32 | 64 or the file's |
| lighting zones (Glove80) | one, `per-key` | `left-half`, `right-half`, `thumbs` | as the simulated Glove80 |
| tap patterns, macro space | as above | as above | as above |

Option A as accepted allowed two changes a person sees: the offline boards hold 64 tap patterns and 256 bytes of macros. Taken from the build, the boards would also change:
- **Forks: 16 to 8** on every MoErgo board, simulated and offline. A file with more than eight forks would lose or refuse the rest. No fixture has any.
- **The simulated Glove80's tap patterns (16 to 64) and macro space (512 to 256 bytes)**, which the Device screen shows.
- **Zones:** a file whose lights name `left-half`, `right-half` or `thumbs` lowers against the offline Glove80's zones; with the build's one `per-key` zone it would not open.

Each needs a choice before todo 73 goes on. Either the change is allowed, or the number is kept as something other than a build fact (for example demo state, or a board fact for the zones), or the firmware changes.

## Consequences

Either way, adding a board today takes, besides its profile: its own tables in `model/boards/` (keys and LEDs, geometry, key groups, add-ons, Magic layer, new layout), a simulated `BoardSpec` in `session/mock/` and an entry in the offline templates (`session/offline/board.ts`, with `MoErgoBoard` in `model/boards/transfer.ts`), and its id in `src/architecture/board-facts.ts`. After A, the simulated and offline boards are no longer among them.

## Kept true by

Nothing yet: this records a question.
