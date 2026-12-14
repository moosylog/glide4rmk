// The pointing configuration: the trackpads' settings and the layers they act on.

import type { PointingConfig } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import { normalizePointingConfig } from "../../model/pointing";
import { sameValue } from "../../model/deep-equal";
import type { WholeItem } from "./types";

/** A configuration without its revision, which the keyboard counts. */
const body = (config: PointingConfig | null) => (config ? { ...config, revision: 0 } : null);

export const pointing = {
  kind: "pointing",
  description: "The pointing devices' settings, and the layers on which they act otherwise.",
  read: {
    label: "pointing configuration",
    optional: true,
    // Read as the draft keeps it, so an unchanged configuration compares equal.
    run: async (session) => ({ value: normalizePointingConfig(await session.pointing.get()) }),
    empty: null,
    asked: "pointingSupported",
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
