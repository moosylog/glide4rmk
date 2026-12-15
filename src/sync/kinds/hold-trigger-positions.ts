// The hold-trigger keys: pressing one of them makes a tap-hold key held, for
// the profile it names (the default profile: every profile that has none).

import { DEFAULT_TAP_HOLD_PROFILE } from "../../model/morse";
import type { WholeItem } from "./types";
import { HOLD_TRIGGER_POSITION } from "../../model/item-schemas";
import { list } from "../../model/schema";

export const holdTriggerPositions = {
  kind: "holdTriggerPositions",
  description: "The keys that, pressed while a tap-hold key is down, make it held; per tap-hold profile.",
  schema: list(HOLD_TRIGGER_POSITION),
  capability: "behaviors.profiles.holdTriggers",
  read: {
    label: "morse hold-trigger positions",
    optional: true,
    async run(session) {
      const { capacity, positions } = await session.behavior.holdTriggerPositions();
      return { value: positions, size: capacity };
    },
    empty: undefined,
    asked: true,
  },
  write: (session, value) => session.behavior.setHoldTriggerPositions(value),
  phase: "change",
  review: "profiles",
  file: {
    section: "behaviors",
    key: "hold_trigger_positions",
    noun: "morse hold trigger position",
    name: "the hold-trigger keys",
    sized: true,
    moergoJson: false,
    check(positions, { sizes }) {
      const profiles = sizes.morseProfiles ?? 0;
      const invalid = positions.find((position) => position.profile !== DEFAULT_TAP_HOLD_PROFILE && position.profile >= profiles);
      return invalid ? `profile ${invalid.profile}; this keyboard holds ${profiles} profile slots` : null;
    },
  },
} satisfies WholeItem<"holdTriggerPositions">;
