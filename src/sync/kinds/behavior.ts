// The keyboard-wide timings: tapping term, combo timeout and the rest.

import type { WholeItem } from "./types";

export const behavior = {
  kind: "behavior",
  description: "The keyboard-wide timings: tapping term, combo timeout, one-shot timeout and the like.",
  read: { label: "behavior timing", optional: true, run: async (session) => ({ value: await session.behavior.get() }), empty: undefined, asked: true },
  write: (session, value) => session.behavior.set(value),
  phase: "change",
  review: "settings",
  file: { section: "behaviors", key: "config", noun: "global behavior timing", name: "the behavior timing", moergoJson: false },
} satisfies WholeItem<"behavior">;
