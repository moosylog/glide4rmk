// A timing profile in a few words, and the decision modes with the words the editors show.

import type { MorseMode, MorseProfile } from "../model/action-types";
import { MORSE_MODE_IDS, TIMING_RANGE, timingIssues, type TimingIssue, type TimingMillis } from "../model/morse-timing";
import type { TermId } from "./terms";

/** The words each field in milliseconds goes by. */
export const TIMING_LABELS: Record<TimingMillis, TermId> = {
  hold_timeout_ms: "timing.hold",
  gap_timeout_ms: "timing.gap",
  quick_tap_timeout_ms: "timing.quickTap",
  prior_idle_time_ms: "timing.idle",
};

/** The range a field may hold, as the editors show it: `0–5000 ms`. */
export const TIMING_RANGE_TEXT = `${TIMING_RANGE.min}–${TIMING_RANGE.max} ms`;

/** The red line under a field the keyboard would not take; says what is blocked first. */
export function timingLine({ kind, value }: TimingIssue): string {
  return kind === "range" ? `Apply is blocked until this is ${TIMING_RANGE_TEXT} (now ${value} ms)` : `Apply is blocked until this is a whole number of ms (now ${value})`;
}

/** Why Apply is blocked, naming the first field at fault; null when every field is fine. */
export function timingProblem(profile: MorseProfile, term: (id: TermId) => string): string | null {
  const [issue] = timingIssues(profile);
  if (!issue) return null;
  const label = term(TIMING_LABELS[issue.key]);
  return issue.kind === "range" ? `${label} must be ${TIMING_RANGE_TEXT}` : `${label} must be a whole number of ms`;
}

/** What a timing sets, in a few words; nothing set, that it follows the keyboard. */
export function morseProfileSummary(profile: MorseProfile, term: (id: TermId) => string): string {
  const parts: string[] = [];
  if (profile.hold_timeout_ms !== undefined) parts.push(`${profile.hold_timeout_ms} ms hold`);
  if (profile.prior_idle_time_ms !== undefined) parts.push(`${profile.prior_idle_time_ms} ms idle`);
  if (profile.mode !== undefined) parts.push(modeLabel(profile.mode));
  if (profile.opposite_hand_hold === true) parts.push("opposite-hand hold");
  if (profile.unilateral_tap === true) parts.push("unilateral tap");
  if (profile.enable_flow_tap === true) parts.push("flow tap");
  return parts.join(" · ") || term("timing.inherits");
}

/** Every morse decision mode, with the label the editors show. */
export const MORSE_MODES: ReadonlyArray<{ id: MorseMode; label: string }> = MORSE_MODE_IDS.map((id) => ({ id, label: modeLabel(id) }));

/** A mode as the editors and summaries write it: PermissiveHold → Permissive hold. */
export function modeLabel(mode: MorseMode): string {
  const words = mode.replace(/([a-z])([A-Z])/g, "$1 $2");
  return words.charAt(0) + words.slice(1).toLowerCase();
}
