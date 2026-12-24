// What the RMK that GLIDE4RMK's boards run (colonelpanic8's fork) adds to the
// keys and tap-hold timings of standard RMK. A keyboard on standard RMK refuses
// such a key, and keeps such a timing without acting on it, so neither is
// offered there (the capability `keys.extended`). Compared at standard RMK
// fa140731 and the fork 5d818bf6 (rmk-types/src/action, keycode, morse.rs). Pure.

import type { MorseMode, MorseProfile } from "./action-types";

/** Actions and keys only the fork has, by RMK's names. */
const EXTENDED_ACTIONS: ReadonlySet<string> = new Set([
  "OutputUsb", "OutputBluetooth", "UnicodeModeCycle", "MaintenanceModeToggle", "CtrlGuiSwapToggle",
  "OutputModeCycle",
  "BrightnessMinimum", "BrightnessMaximum", "BrightnessAuto",
  "Unicode",
  // Standard RMK has another key (Sticky) under this one's number, so it would take it for that.
  "LayerModTap",
]);

/** Whether standard RMK knows every action in `value` (an action, or anything that holds some). */
export function knownToStandardRmk(value: unknown): boolean {
  if (typeof value === "string") return !EXTENDED_ACTIONS.has(value);
  if (Array.isArray(value)) return value.every(knownToStandardRmk);
  if (typeof value !== "object" || value === null) return true;
  return Object.entries(value).every(([name, inner]) => !EXTENDED_ACTIONS.has(name) && knownToStandardRmk(inner));
}

/** The tap-hold timing fields only the fork acts on. */
export const EXTENDED_TIMING: ReadonlySet<keyof MorseProfile> = new Set([
  "opposite_hand_hold", "prior_idle_time_ms", "retro_tap", "hold_trigger_on_release",
]);

/** The tap-hold decision only the fork makes. */
export const EXTENDED_MODE: MorseMode = "TapUnlessInterrupted";
