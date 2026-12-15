// The behavior options: keyboard-wide choices such as the tri-layer.

import type { BehaviorOptions } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import type { WholeItem } from "./types";
import { MORSE_PROFILE } from "../../model/item-schemas";
import { about, exactly, flag, integer, maybe, nullable, object, tuple } from "../../model/schema";

export const behaviorOptions = {
  kind: "behaviorOptions",
  description: "Keyboard-wide behavior choices, such as the three layers of the tri-layer and the prior-idle time.",
  schema: nullable(
    exactly<BehaviorOptions>()(
      object({
        tri_layer: maybe(about(tuple(integer(0), integer(0), integer(0)), "[lower, upper, the layer both turn on].")),
        combo_prior_idle_ms: maybe(integer(0, 0xffff)),
        oneshot_activate_on_keypress: flag(),
        oneshot_quick_release: flag(),
        morse_enable_flow_tap: flag(),
        morse_prior_idle_ms: integer(0, 0xffff),
        morse_default_profile: MORSE_PROFILE,
      }),
    ),
  ),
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
