// The pointing configuration: the trackpads' settings and the layers they act on.

import type { PointingConfig } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import { normalizePointingConfig } from "../../model/pointing";
import { sameValue } from "../../model/deep-equal";
import { HID_KEY } from "../../model/action-catalog";
import { about, exactly, flag, integer, list, nullable, object, tagged, type Schema } from "../../model/schema";
import type { WholeItem } from "./types";

const count = integer(0);
const CURSOR = object({ multiplier_x: count, multiplier_y: count, divisor_x: count, divisor_y: count, invert_x: flag(), invert_y: flag() });
const AXIS = object({ multiplier: count, divisor: count, invert: flag() });
const ARROWS = { keycode_up: HID_KEY, keycode_down: HID_KEY, keycode_left: HID_KEY, keycode_right: HID_KEY };

/** What a pointing device does: move the cursor, scroll, type arrow keys … */
const MODE = about(
  tagged({
    Cursor: CURSOR,
    Scroll: object({ wheel: AXIS, pan: AXIS }),
    Sniper: object({ multiplier: count, divisor: count, invert_x: flag(), invert_y: flag() }),
    Caret: object({ disable_x: flag(), disable_y: flag(), invert_x: flag(), invert_y: flag(), threshold: count, ...ARROWS }),
    Drag: object({ cursor: CURSOR, toggled_by: count, latches: count }),
    Press: object({ cursor: CURSOR, holds: count }),
    Keypad: object({ disable_x: flag(), disable_y: flag(), invert_x: flag(), invert_y: flag(), threshold_x: count, threshold_y: count, ...ARROWS, keycode_tap: HID_KEY }),
    CursorRemap: object({ cursor: CURSOR, primary_button: count }),
  }),
  "What a pointing device does: move the cursor, scroll, type arrow keys, drag …",
);

const POINTING: Schema<PointingConfig | null> = nullable(
  exactly<PointingConfig>()(
    object({
      revision: about(count, "The keyboard's count of changes; a write goes on top of the one it holds."),
      device_count: count,
      devices: list(object({ device_id: count, mode: MODE })),
      override_count: count,
      overrides: about(list(object({ layer: integer(0), device_id: count, mode: MODE })), "What a device does instead while a layer is on."),
    }),
  ),
);

/** A configuration without its revision, which the keyboard counts. */
const body = (config: PointingConfig | null) => (config ? { ...config, revision: 0 } : null);

export const pointing = {
  kind: "pointing",
  description: "The pointing devices' settings, and the layers on which they act otherwise.",
  schema: POINTING,
  capability: "pointing",
  read: {
    label: "pointing configuration",
    optional: true,
    // Read as the draft keeps it, so an unchanged configuration compares equal.
    run: async (session) => ({ value: normalizePointingConfig(await session.pointing.get()) }),
    empty: null,
  },
  same: (a, b) => sameValue(body(a), body(b)),
  // The keyboard takes a configuration only on top of the revision it holds.
  async write(session, value) {
    if (!value) throw new Error("the pointing configuration was not read");
    const current = await session.pointing.get();
    await session.pointing.set({ ...value, revision: current.revision });
  },
  phase: "change",
  remapLayers: (config, mapping): PointingConfig => ({
    ...structuredClone(config),
    overrides: config.overrides.map((override) => ({ ...structuredClone(override), layer: mapLayer(override.layer, mapping, "pointing override") })),
  }),
  review: "pointing",
} satisfies WholeItem<"pointing">;
