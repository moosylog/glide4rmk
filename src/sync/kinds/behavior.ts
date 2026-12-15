// The keyboard-wide timings: tapping term, combo timeout and the rest.

import type { WholeItem } from "./types";
import type { BehaviorConfig } from "../../model/wire";
import { MORSE_PROFILE } from "../../model/item-schemas";
import { about, exactly, integer, object } from "../../model/schema";

const MILLIS = about(integer(0, 0xffff), "Milliseconds.");

export const behavior = {
  kind: "behavior",
  description: "The keyboard-wide timings: tapping term, combo timeout, one-shot timeout and the like.",
  schema: exactly<BehaviorConfig>()(
    object({
      combo_timeout_ms: MILLIS,
      oneshot_timeout_ms: MILLIS,
      tap_interval_ms: MILLIS,
      tap_capslock_interval_ms: MILLIS,
      morse_default_profile: MORSE_PROFILE,
      morse_prior_idle_time_ms: MILLIS,
    }),
  ),
  read: { label: "behavior timing", optional: true, run: async (session) => ({ value: await session.behavior.get() }), empty: undefined, asked: true },
  write: (session, value) => session.behavior.set(value),
  phase: "change",
  review: "settings",
  file: { section: "behaviors", key: "config", noun: "global behavior timing", name: "the behavior timing", moergoJson: false },
} satisfies WholeItem<"behavior">;
