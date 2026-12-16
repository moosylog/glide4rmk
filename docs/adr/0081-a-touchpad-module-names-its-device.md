# 0081. A touchpad module names its device, or says why it has none

**Status:** Accepted; amended by 0083

**History:** Accepted. Amends ADR 0028: a fitted module is clickable.

## Context

ADR 0028 drew a Glove80 layout's touchpad modules but left them unclickable: which pointing device the firmware gives each was not known. The person sees two touchpads and nothing to set them up with, and no reason why. The reason is the firmware's: RMK's Glove80 build (`moergo-rmk`, `crates/glove80-rmk`) has no touchpad driver, so no pointing device answers for a module and a setting made for one would do nothing. The Go60's build drives its built-in pads as devices 0 and 1 (`crates/go60-rmk/src/trackpad.rs`).

## Decision

- **An add-on place names the pointing device its board's RMK build drives it as** (`deviceId` on `AddOnPlace`, `model/boards/add-ons.ts`), where the build drives one. It is a board fact, kept with the place.
- **A fitted module is clickable.** With a device id and the `pointing` capability, it is that device: drawn with what it does and opening the same touchpad window as a built-in pad (`ui/pointing/`). Without one, its window says the firmware cannot use touchpad modules yet, that the layout keeps it fitted, and what the window will offer once it can; it changes nothing.
- The Glove80's places have no device id until its build drives the modules; then giving each its id is the whole change.

## Alternatives

- Guessing the ids (left 0, right 1, as the Go60's): the window would make settings no device reads, and the file would keep them as if they worked.
- Leaving the modules unclickable: the person is not told why there is nothing to set.

## Consequences

- A Glove80 layout with modules shows them as pads; clicking one explains, in the voice in use, without naming a board.
- When a firmware drives modules, its profile's places gain ids and the pads work like the Go60's, with no change to the screens.

## Kept true by

`src/model/boards/add-ons.test.ts`, `src/ui/keymap/touchpads.click.test.tsx`
