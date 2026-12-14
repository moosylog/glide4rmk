// The behavior options: keyboard-wide choices such as the tri-layer.

import type { BehaviorOptions } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import type { WholeItem } from "./types";

export const behaviorOptions = {
  kind: "behaviorOptions",
  description: "Keyboard-wide behavior choices, such as the three layers of the tri-layer and the prior-idle time.",
  read: { label: "behavior options", optional: true, run: async (session) => ({ value: await session.behavior.options() }), empty: null },
  // Never sent unread: an item null on your side is not compared (`bothHold`).
  write: (session, value) => (value ? session.behavior.setOptions(value) : Promise.reject(new Error("behavior options were not read"))),
  phase: "change",
  remapLayers: (options, mapping): BehaviorOptions => ({
    ...structuredClone(options),
    tri_layer: options.tri_layer?.map((layer) => mapLayer(layer, mapping, "tri-layer behavior")) as [number, number, number] | undefined,
  }),
  review: "settings",
  file: { section: "behaviors", key: "options", noun: "behavior options", name: "the behavior options", moergoJson: false },
} satisfies WholeItem<"behaviorOptions">;
