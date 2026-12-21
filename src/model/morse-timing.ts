// A tap-hold timing (a profile's, a tap pattern's own) field by field: which
// fields hold milliseconds, which are switches, the decision modes, and the
// one rule between them. Every editor, the Flows' set_timing_profile and the
// summaries read the fields from here, so a field is named once. Pure.

import type { MorseMode, MorseProfile } from "./action-types";

/** The fields in milliseconds; left out, the keyboard's default. */
export const TIMING_MILLIS = ["hold_timeout_ms", "gap_timeout_ms", "quick_tap_timeout_ms", "prior_idle_time_ms"] as const satisfies readonly (keyof MorseProfile)[];

/** The fields that are on or off; left out, the keyboard's default. */
export const TIMING_SWITCHES = ["unilateral_tap", "opposite_hand_hold", "enable_flow_tap", "retro_tap", "hold_trigger_on_release"] as const satisfies readonly (keyof MorseProfile)[];

export type TimingMillis = (typeof TIMING_MILLIS)[number];
export type TimingSwitch = (typeof TIMING_SWITCHES)[number];

/** What a field in milliseconds may hold: a whole number in this range (the keyboard keeps no more). */
export const TIMING_RANGE = { min: 0, max: 5000 } as const;

/** A field in milliseconds whose value the keyboard would not take. */
export interface TimingIssue {
  key: TimingMillis;
  value: number;
  /** Out of the range, or in it but not a whole number. */
  kind: "range" | "whole";
}

/** The fields that hold a value the keyboard would not take, in field order; a field left empty is fine. */
export function timingIssues(timing: MorseProfile): TimingIssue[] {
  const issues: TimingIssue[] = [];
  for (const key of TIMING_MILLIS) {
    const value = timing[key];
    if (value === undefined) continue;
    if (!(value >= TIMING_RANGE.min && value <= TIMING_RANGE.max)) issues.push({ key, value, kind: "range" });
    else if (!Number.isInteger(value)) issues.push({ key, value, kind: "whole" });
  }
  return issues;
}

/** How a tap-hold decides, in the order the editors list them. */
export const MORSE_MODE_IDS: readonly MorseMode[] = ["Normal", "PermissiveHold", "HoldOnOtherPress", "TapUnlessInterrupted"];

/** The two switches that decide the same thing the opposite way: turning one on clears the other. */
const EXCLUSIVE: Partial<Record<TimingSwitch, TimingSwitch>> = { unilateral_tap: "opposite_hand_hold", opposite_hand_hold: "unilateral_tap" };

/** The timing with one switch set (undefined: the default); one that excludes another clears it. */
export function withSwitch(timing: MorseProfile, key: TimingSwitch, value: boolean | undefined): MorseProfile {
  const next = { ...timing, [key]: value };
  const other = EXCLUSIVE[key];
  if (value === true && other) next[other] = undefined;
  return next;
}
