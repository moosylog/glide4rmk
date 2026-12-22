// The keyboard's effects, computed by the firmware's own effect crate
// (nix/effect-frames, ADR 0089), for drawing them on the board. Loaded only
// when something shows them.

import init, { Effects, effect_names, palette_names } from "../vendor/effects-wasm/effect_frames";

export type { Effects };

export interface EffectEngine {
  /** The effects and palettes in the firmware's order, as a keyboard with the
   *  newest of them lists them. */
  effects: string[];
  palettes: string[];
  /** One board's effects: `positions` is x, y per LED in slot order, in any
   *  one unit; `overlay` below 0 is no second effect. Call `free` when done. */
  board(positions: Int32Array, effect: number, overlay: number): Effects;
}

let loading: Promise<EffectEngine> | null = null;

export function loadEffectEngine(): Promise<EffectEngine> {
  loading ??= init().then(
    () => ({
      effects: effect_names(),
      palettes: palette_names(),
      board: (positions: Int32Array, effect: number, overlay: number) => new Effects(positions, effect, overlay),
    }),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}
