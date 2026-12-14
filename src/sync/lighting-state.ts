// The part of the keyboard's lighting state the image keeps and a write sets. Pure.

import type { LightingMutableState, LightingState } from "../model/wire";

/** The part of the lighting state a write sets. */
export function mutableLighting(state: LightingState): LightingMutableState {
  return { output_enabled: state.output_enabled, output_brightness: state.output_brightness, background: { ...state.background } };
}
