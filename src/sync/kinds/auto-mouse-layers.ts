// The auto-mouse layers: layers turned on while a pointing device moves.

import type { AutoMouseLayerConfig } from "../../model/wire";
import { mapLayer } from "../../model/layer-mapping";
import type { WholeItem } from "./types";
import { KEY_CODE } from "../../model/action-catalog";
import { exactly, flag, integer, list, maybe, object } from "../../model/schema";

export const autoMouseLayers = {
  kind: "autoMouseLayers",
  description: "The layers turned on while a pointing device moves, and for how long after it stops.",
  schema: list(
    exactly<AutoMouseLayerConfig>()(
      object({
        device_id: maybe(integer(0)),
        target_layer: integer(0),
        timeout_ms: integer(0),
        threshold: integer(0),
        deactivate_on_key: flag(),
        extra_mouse_keys: list(KEY_CODE),
        reset_timeout_on_key: flag(),
      }),
    ),
  ),
  read: {
    label: "auto-mouse layers",
    optional: true,
    async run(session) {
      const { capacity, configs } = await session.behavior.autoMouseLayers();
      return { value: configs, size: capacity };
    },
    empty: undefined,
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
