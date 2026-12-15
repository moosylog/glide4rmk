// Which keys can make a tap-hold a hold (RMK's positional hold triggers): a
// profile's keys set with its timing by update_behavior and add_behavior, and
// any profile's, or the board default's, by set_hold_triggers. The keyboard
// keeps them in one table the profiles share; it has to fit. Pure.

import type { MatrixPosition } from "../model/action-types";
import { holdTriggerProblem, withHoldTriggers } from "../model/hold-triggers";
import { DEFAULT_TAP_HOLD_PROFILE } from "../model/morse";
import type { KeyboardImage } from "../sync/image";
import { POSITION } from "../model/item-schemas";
import { about, list, object, optional, text } from "../model/schema";
import { failed, type Operation, type OperationFacts } from "./types";

/** A profile's keys that can make it a hold (add_behavior and update_behavior take them too). */
export const HOLD_TRIGGER_KEYS = about(
  list(POSITION),
  "Profiles only: the keys that can make it a hold; none lets the board default decide. Left out keeps them.",
);

/** The image with this profile's hold-trigger keys, or why it cannot be. */
export function withProfileHoldTriggers(image: KeyboardImage, profile: number, places: readonly MatrixPosition[], facts: OperationFacts): KeyboardImage | string {
  const table = image.holdTriggerPositions;
  const problem = holdTriggerProblem(table ?? [], profile, places, table ? facts.holdTriggerCapacity : null);
  if (problem) return problem;
  return table ? { ...image, holdTriggerPositions: withHoldTriggers(table, profile, places) } : image;
}

export const setHoldTriggers: Operation<{ profile?: string; keys: readonly MatrixPosition[] }> = {
  name: "set_hold_triggers",
  description: "Sets which keys can make a tap-hold a hold: a profile's, by its name, or the board default's.",
  input: object({
    profile: optional(about(text(), "The profile's name; left out sets the board default, which profiles without keys follow.")),
    keys: about(list(POSITION), "The keys; none lets every key (the board default) or the board default (a profile)."),
  }),
  run(image, { profile, keys }, facts) {
    const wanted = profile?.trim();
    const slot = wanted ? (image.morseProfiles ?? []).find((entry) => entry?.name === wanted)?.index : DEFAULT_TAP_HOLD_PROFILE;
    if (slot === undefined) return failed(`There is no profile called ${wanted}`);
    const next = withProfileHoldTriggers(image, slot, keys, facts);
    return typeof next === "string" ? failed(next) : { ok: true, image: next };
  },
};
