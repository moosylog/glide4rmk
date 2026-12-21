import { describe, expect, it } from "vitest";
import { emptyMorseProfile } from "./slots";
import { TIMING_MILLIS, TIMING_RANGE, TIMING_SWITCHES, timingIssues, withSwitch } from "./morse-timing";

describe("a timing's fields", () => {
  it("name every field of a profile once, besides its mode", () => {
    const fields = Object.keys(emptyMorseProfile()).filter((field) => field !== "mode").sort();
    expect([...TIMING_MILLIS, ...TIMING_SWITCHES].sort()).toEqual(fields);
  });

  it("keep unilateral tap and opposite-hand hold from both being on", () => {
    const unilateral = withSwitch(emptyMorseProfile(), "unilateral_tap", true);
    const opposite = withSwitch(unilateral, "opposite_hand_hold", true);
    expect(opposite.opposite_hand_hold).toBe(true);
    expect(opposite.unilateral_tap).toBeUndefined();
    expect(withSwitch(opposite, "unilateral_tap", false)).toMatchObject({ unilateral_tap: false, opposite_hand_hold: true });
    expect(withSwitch(unilateral, "retro_tap", true)).toMatchObject({ unilateral_tap: true, retro_tap: true });
  });

  it("report only the fields the keyboard would not take", () => {
    const base = emptyMorseProfile();
    expect(timingIssues(base)).toEqual([]);
    expect(timingIssues({ ...base, hold_timeout_ms: TIMING_RANGE.min, gap_timeout_ms: TIMING_RANGE.max })).toEqual([]);
    expect(timingIssues({ ...base, hold_timeout_ms: -1, quick_tap_timeout_ms: 5001, prior_idle_time_ms: 1.5 })).toEqual([
      { key: "hold_timeout_ms", value: -1, kind: "range" },
      { key: "quick_tap_timeout_ms", value: 5001, kind: "range" },
      { key: "prior_idle_time_ms", value: 1.5, kind: "whole" },
    ]);
  });
});
