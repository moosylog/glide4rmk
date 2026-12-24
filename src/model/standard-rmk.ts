// What the RMK that GLIDE4RMK's boards run (colonelpanic8's fork) adds to the
// keys and tap-hold timings of standard RMK. A keyboard on standard RMK refuses
// such a key, and keeps such a timing without acting on it, so neither is
// offered nor written there (the capability `keys.extended`). Compared at
// standard RMK fa140731 and the fork 5d818bf6 (rmk-types/src/action, keycode,
// morse.rs). Pure.

import type { MorseMode, MorseProfile } from "./action-types";

/** Actions and keys only the fork has, by RMK's names, and what each is called. */
const EXTENDED_ACTIONS: ReadonlyMap<string, string> = new Map([
  ["OutputUsb", "typing over USB"],
  ["OutputBluetooth", "typing over Bluetooth"],
  ["UnicodeModeCycle", "the next Unicode mode"],
  ["MaintenanceModeToggle", "maintenance mode"],
  ["CtrlGuiSwapToggle", "swapping Ctrl and GUI"],
  ["OutputModeCycle", "the next lighting output mode"],
  ["BrightnessMinimum", "the lowest screen brightness"],
  ["BrightnessMaximum", "the highest screen brightness"],
  ["BrightnessAuto", "automatic screen brightness"],
  ["Unicode", "a Unicode character"],
  // Standard RMK has another key (Sticky) under this one's number, so it would take it for that.
  ["LayerModTap", "a layer with a modifier when held"],
]);

/** A key read from a keyboard on standard RMK that this app does not know (session/link-keys.ts). */
const UNKNOWN = "Unknown";

/** The first of `names` that `value` (an action, or anything that holds some) holds. */
function held(value: unknown, names: { has(name: string): boolean }): string | undefined {
  if (typeof value === "string") return names.has(value) ? value : undefined;
  if (typeof value !== "object" || value === null) return undefined;
  if (Array.isArray(value)) {
    for (const inner of value) {
      const found = held(inner, names);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  for (const [name, inner] of Object.entries(value)) {
    const found = names.has(name) ? name : held(inner, names);
    if (found !== undefined) return found;
  }
  return undefined;
}

/** Whether standard RMK knows every action in `value` (an action, or anything that holds some). */
export const knownToStandardRmk = (value: unknown): boolean => held(value, EXTENDED_ACTIONS) === undefined;

const ONLY_UNKNOWN = new Set([UNKNOWN]);

/** What of `value` a keyboard would take for something else, in words; null
 *  when it takes all of it. `extended`: it has the fork's keys, and then not
 *  the ones only standard RMK has. */
export function foreignAction(value: unknown, extended: boolean): string | null {
  const name = held(value, extended ? ONLY_UNKNOWN : EXTENDED_ACTIONS);
  if (name === undefined) return null;
  return EXTENDED_ACTIONS.get(name) ?? "a key of another keyboard's";
}

/** The tap-hold timing fields only the fork acts on. */
export const EXTENDED_TIMING: ReadonlySet<keyof MorseProfile> = new Set([
  "opposite_hand_hold", "prior_idle_time_ms", "retro_tap", "hold_trigger_on_release",
]);

/** The tap-hold decision only the fork makes. */
export const EXTENDED_MODE: MorseMode = "TapUnlessInterrupted";
