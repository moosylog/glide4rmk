import { describe, expect, it } from "vitest";
import { parseLimits, reportedLimits, withLimits } from "./limits";
import { BOARD_PROFILES } from "./profiles";

const caps = { num_layers: 8, num_ble_profiles: 2, max_combos: 4, max_combo_keys: 3, max_macros: 0, macro_space_size: 0, max_morses: 5, max_patterns_per_key: 4, max_forks: 0 };

describe("board limits", () => {
  it("keeps what a keyboard reports, zeros included, and nothing it does not have", () => {
    const limits = reportedLimits({ caps, sceneCells: null, lightRules: 12 });
    expect(limits).toMatchObject({ layers: 8, macroBytes: 0, forks: 0, lightRules: 12 });
    expect(limits).not.toHaveProperty("sceneCells");
  });

  it("reads back only limits, and nothing from unreadable text", () => {
    expect(parseLimits(JSON.stringify({ forks: 2, layers: -1, other: 9 }))).toEqual({ forks: 2 });
    expect(parseLimits("not json")).toBeUndefined();
    expect(parseLimits(null)).toBeUndefined();
    expect(parseLimits("{}")).toBeUndefined();
  });

  it("lays kept limits over a profile's own", () => {
    const [profile] = BOARD_PROFILES;
    expect(withLimits(profile, { forks: 3 }).build).toMatchObject({ forks: 3, combos: profile.build!.combos });
    expect(withLimits(profile, undefined)).toBe(profile);
  });
});
