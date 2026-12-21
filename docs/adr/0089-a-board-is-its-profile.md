# 0089. A board is its profile: the simulated and offline boards are built from it

**Status:** Accepted

**History:** Accepted; refines 0034 and 0067. Point 2 of the architecture evaluation, todo 73.

## Context

A board was defined three times: its profile (`model/boards/`), a simulated board with tables of its own (`session/mock/glove80.ts`, the last file over the size limit) and an offline board (the Go60's own template in `session/offline/go60.ts`, the Glove80's borrowed from the simulated Glove80). A new RMK board (todo 49) would have added three.

## Decision

- **The profile holds what a board is.** Beside its matrix, labels, groups and add-ons it now holds where each key sits (`keyCenters`), which LED lies under each key and the zones the LEDs form (`leds`), the index of its Magic layer, and what its RMK build keeps (`build`: layer slots, Bluetooth profiles, scene cells, different lights, tap-hold slots).
- **A simulated board is `profileBoard(profile)`** (`session/mock/from-profile.ts`): the keys, the LED topology, the capacities, the trackpads and the extension effects (`mock/effect-pack.ts`, the one MoErgo firmware pack) from the profile alone, with no key bound and nothing stored, as a board fresh from the factory.
- **The demo Glove80 is that board with demo content laid over it** (`session/mock/glove80.ts`: a keymap, a few advanced slots, lights; four layer slots on purpose, so tests have vacant ones to paste into). The offline board's template is `profileBoard` of the board's profile, with the file laid over it (`session/offline/board.ts`); a layer the file does not name is `Layer n`.

## Alternatives

- Keep a template per board next to its profile: each new board would again need a table that the profile already has.

## Consequences

- Another RMK board starts with a profile; its simulated board, its offline board and its screens follow.
- `session/mock/glove80.ts` is under the size limit and the list of larger files is empty.

## Kept true by

`src/session/mock/from-profile.test.ts` (every profile alone, as a simulated board, as a new layout), `src/ui/every-screen.test.tsx` (every screen on each profile alone), `src/architecture/file-size.test.ts`
