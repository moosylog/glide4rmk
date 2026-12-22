# 0098. Effect frames come from the firmware's effect crate

**Status:** Accepted

## Context

The board is to show what the lights do, effects included (`docs/plans/rgb-ux.md`). A keyboard without an opened connection has no frame to read, and a connected one is too slow to animate from. The effects are twelve pieces of stateful code and, for Custom, a program the keyboard runs.

## Decision

- **The browser runs the firmware's effect crate, `rmk-palettefx`, as WebAssembly,** with its `program` feature. No effect is written in TypeScript.
- **`nix/effect-frames` is a wrapper with no effect of its own.** It holds what the crate's `PaletteFxSource` holds (that adapter needs RMK) and calls the same `EffectStack`: two slots, each effect's settings, the program, up to 16 waiting key presses. LED places are scaled as RMK's `TopologyLayout` scales them.
- **The flake pins `rmk-palettefx` at the revision the pinned `moergo-rmk` builds with** (its submodule). Moving one means moving `moergo-rmk`, `rmk` and `rmk-palettefx` together.
- It is a third WASM client, `effects-wasm`, built, cached and released as the others (ADR 0082). The screens reach it through `src/config/effect-frames.ts`, which loads it only when asked.
- **Golden frames come from the firmware's code, not from the wrapper:** `scripts/effect-golden.sh` runs `PaletteFxSource` and `TopologyLayout` natively, and `effect-frames.golden.test.ts` wants the same bytes from the WebAssembly.

## Alternatives

- A TypeScript port: it would differ from the keyboard in ways nobody sees until a keyboard is beside the screen, and every firmware change would be ported by hand.
- Reading frames from the keyboard: needs a keyboard, and newer firmware; an opened file has neither.

## Consequences

- A keyboard with older firmware may animate a little differently from the screen.
- A change of the wrapper or the pin changes the WASM key, so CI builds all three clients anew.

## Kept true by

`src/config/effect-frames.golden.test.ts`, the flake, `.github/actions/wasm/action.yml`.
