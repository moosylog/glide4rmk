// The behaviors a key can name: combos, morse entries, forks, macros and the timings.
// Ours, not generated: see model/wire.ts.

import type { MatrixPosition } from "./device";
import type { Action, KeyAction, LedIndicator, ModifierCombination, MouseButtons } from "./keys";

/** Bitset state used by fork matching logic. */
export interface StateBits {
  /** Active modifier combination to match. */
  modifiers: ModifierCombination;
  /** LED indicator state to match (Num/Caps/Scroll Lock, etc.). */
  leds: LedIndicator;
  /** Mouse button state to match. */
  mouse: MouseButtons;
}

/** Configuration data for a combo triggered by physical matrix positions. */
export interface PositionCombo {
  positions: MatrixPosition[];
  output: KeyAction;
  /** Bitmask of layers the combo is valid on. */
  layers: number;
}

/** Configuration data for a combo. */
export interface Combo {
  actions: KeyAction[];
  output: KeyAction;
  /** Bitmask of layers the combo is valid on. */
  layers: number;
}

/** Current runtime hold-trigger table and the firmware's compiled capacity. */
export interface MorseHoldTriggerPositionState {
  capacity: number;
  positions: MorseHoldTriggerPosition[];
}

/** Definition of a morse key. */
export interface Morse {
  /** The profile of this morse key, which defines the timing parameters, etc. */
  profile: MorseProfile;
  /** The list of pattern -> action pairs, which can be triggered */
  actions: [number, Action][];
}

/** Fork (key override) configuration. */
export interface Fork {
  /** The key action that activates this fork. */
  trigger: KeyAction;
  /** Output when the state condition is NOT met. */
  negative_output: KeyAction;
  /** Output when the state condition IS met. */
  positive_output: KeyAction;
  /** If any of these state bits are active, the positive branch is taken. */
  match_any: StateBits;
  /** If any of these state bits are active, the fork is suppressed. */
  match_none: StateBits;
  /** Modifiers to keep active when the fork fires. */
  kept_modifiers: ModifierCombination;
  /** Whether this fork's output is checked against other forks that have not yet triggered, allowing chained replacements. */
  bindable: boolean;
  /** Bitmask of layers the trigger must come from. */
  layers: number;
}

/** Mode for morse key behavior */
export type MorseMode = "PermissiveHold" | "HoldOnOtherPress" | "Normal" | "TapUnlessInterrupted";

/** One key position allowed to trigger a tap-hold profile's hold action. */
export interface MorseHoldTriggerPosition {
  profile: number;
  row: number;
  col: number;
}

/** One occupied, stable runtime morse profile slot. */
export interface MorseProfileEntry {
  index: number;
  name: string;
  profile: MorseProfile;
}

/** One page of the sparse named-profile table. */
export interface MorseProfileState {
  capacity: number;
  total: number;
  entries: MorseProfileEntry[];
}

/** One step of a macro. */
export type MacroOp =
  | { Tap: Action } | { Press: Action } | { Release: Action } | { Delay: number } | { Char: number }
  | "PauseForRelease";

/** Protocol-facing behavior configuration (global timing settings). */
export interface BehaviorConfig {
  combo_timeout_ms: number;
  oneshot_timeout_ms: number;
  tap_interval_ms: number;
  tap_capslock_interval_ms: number;
  /** Default profile for morse/tap-hold keys; per-key profiles override it. */
  morse_default_profile: MorseProfile;
  /** Flow-tap window: a morse key pressed within this time of the previous key press is forced to its tap action. */
  morse_prior_idle_time_ms: number;
}

/** Protocol-facing behavior settings added after `BehaviorConfig`. */
export interface BehaviorOptions {
  tri_layer: [number, number, number] | undefined;
  combo_prior_idle_ms: number | undefined;
  oneshot_activate_on_keypress: boolean;
  oneshot_quick_release: boolean;
  morse_enable_flow_tap: boolean;
  morse_prior_idle_ms: number;
  morse_default_profile: MorseProfile;
}

/** Versioned combo representation used by additive Rynk endpoints. */
export type ComboDefinition = { Actions: Combo } | { Positions: PositionCombo };

export type MorseProfile =
  | { unilateral_tap: boolean | undefined; opposite_hand_hold: boolean | undefined; enable_flow_tap: boolean
  | undefined; mode: MorseMode | undefined; hold_timeout_ms: number | undefined; gap_timeout_ms: number
  | undefined; quick_tap_timeout_ms: number | undefined; retro_tap: boolean
  | undefined; prior_idle_time_ms: number | undefined; hold_trigger_on_release: boolean | undefined; };
