// The limits of a board: its profile's standard firmware, or what a keyboard of
// that board last reported, which offline and new files are held to. A
// connected keyboard is never held to either: it shows what it reports. Pure.

import type { DeviceCapabilities } from "../wire";
import type { BoardBuild, BoardProfile } from "./profile";

export type BoardLimits = Omit<BoardBuild, "tryOutLights" | "autoMouseLayers">;

const NAMES = [
  "layers", "bleProfiles", "combos", "comboKeys", "macros", "macroBytes", "morses",
  "patternsPerMorse", "forks", "morseProfiles", "holdTriggerKeys", "lightRules", "sceneCells", "sceneEffects",
] as const satisfies readonly (keyof BoardLimits)[];

/** What a connected keyboard reports of its limits; a surface it lacks is null or absent. */
export interface LimitsReport {
  caps: Pick<DeviceCapabilities, "num_layers" | "num_ble_profiles" | "max_combos" | "max_combo_keys" | "max_macros" | "macro_space_size" | "max_morses" | "max_patterns_per_key" | "max_forks">;
  morseProfiles?: number | null;
  holdTriggerKeys?: number | null;
  lightRules?: number | null;
  sceneCells?: number | null;
  sceneEffects?: number | null;
}

export function reportedLimits({ caps, ...tables }: LimitsReport): Partial<BoardLimits> {
  const all = {
    layers: caps.num_layers,
    bleProfiles: caps.num_ble_profiles,
    combos: caps.max_combos,
    comboKeys: caps.max_combo_keys,
    macros: caps.max_macros,
    macroBytes: caps.macro_space_size,
    morses: caps.max_morses,
    patternsPerMorse: caps.max_patterns_per_key,
    forks: caps.max_forks,
    ...tables,
  };
  return onlyLimits(all);
}

/** The known limits in `value` that are whole numbers of zero or more. */
function onlyLimits(value: object): Partial<BoardLimits> {
  const source = value as Record<string, unknown>;
  return Object.fromEntries(
    NAMES.flatMap((name) => {
      const limit = source[name];
      return typeof limit === "number" && Number.isInteger(limit) && limit >= 0 ? [[name, limit]] : [];
    }),
  );
}

/** Kept limits as stored text; anything unreadable is nothing kept. */
export function parseLimits(text: string | null): Partial<BoardLimits> | undefined {
  if (text === null) return undefined;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) return undefined;
    const limits = onlyLimits(value);
    return Object.keys(limits).length > 0 ? limits : undefined;
  } catch {
    return undefined;
  }
}

/** The profile with `limits` in place of its standard ones. */
export function withLimits(profile: BoardProfile, limits: Partial<BoardLimits> | undefined): BoardProfile {
  return limits && profile.build ? { ...profile, build: { ...profile.build, ...limits } } : profile;
}
