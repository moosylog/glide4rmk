// The auto-mouse layers: layers turned on while a pointing device moves.

import type { AutoMouseLayerConfig } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import type { WholeItem } from "./types";

export const autoMouseLayers = {
  kind: "autoMouseLayers",
  description: "The layers turned on while a pointing device moves, and for how long after it stops.",
  read: {
    label: "auto-mouse layers",
    optional: true,
    async run(session) {
      const { capacity, configs } = await session.behavior.autoMouseLayers();
      return { value: configs, size: capacity };
    },
    empty: [],
  },
  write: (session, value) => session.behavior.setAutoMouseLayers(value),
  phase: "change",
  remapLayers: (configs, mapping) =>
    configs.map((config): AutoMouseLayerConfig => ({
      ...structuredClone(config),
      target_layer: mapLayer(config.target_layer, mapping, "auto-mouse layer"),
    })),
  review: "settings",
  needs: "pointing",
  file: { section: "behaviors", key: "auto_mouse_layers", noun: "auto-mouse layer", name: "the automatic mouse layers", sized: true, moergoJson: false },
} satisfies WholeItem<"autoMouseLayers">;
