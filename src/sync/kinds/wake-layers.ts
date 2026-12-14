// The wake layers (MoErgo's Magic layers): the layers that turn the lights on
// while the output mode keeps them off.

import { remapMask } from "../../model/layer-mapping";
import type { WholeItem } from "./types";

export const wakeLayers = {
  kind: "wakeLayers",
  description: "The layers that turn the lights on while the output mode keeps them off, as a mask of layers.",
  capability: "lighting.output",
  read: {
    label: "lighting output mode",
    optional: true,
    run: async (session) => ({ value: (await session.lighting.outputMode()).wake_layers }),
    empty: 0,
    fromReports: true,
  },
  write: (session, value) => session.lighting.setWakeLayers(value).then(() => undefined),
  words: () => "The layers that wake the lights",
  phase: "change",
  remapLayers: remapMask,
  review: "lightingControls",
} satisfies WholeItem<"wakeLayers">;
