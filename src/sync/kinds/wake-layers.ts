// The wake layers (MoErgo's Magic layers): the layers that turn the lights on
// while the output mode keeps them off.

import { remapMask } from "../../model/layer-mapping";
import { plural, withPart } from "./indexed";
import type { WholeItem } from "./types";
import { about, integer } from "../../model/schema";

export const wakeLayers = {
  kind: "wakeLayers",
  description: "The layers that turn the lights on while the output mode keeps them off, as a mask of layers.",
  schema: about(integer(0, 0xffffffff), "One bit per layer (bit 0 is layer 0)."),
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
  // With the output mode, which the keyboard keeps: it is cycled from the
  // Magic layer, and nothing writes it.
  place: {
    section: "lighting",
    keys: ["output_mode", "wake_layers"],
    at: 2,
    name: "the Magic layers",
    out(image, { lighting: { outputMode, controls } }) {
      const mask = outputMode ? image.wakeLayers : controls.wake_layers;
      return {
        output_mode: outputMode?.mode ?? "AlwaysOn",
        wake_layers: image.layers.flatMap((_, layer) => (((mask >>> layer) & 1) === 1 ? [layer] : [])),
      };
    },
    into(image, { output_mode: mode, wake_layers: layers }, { reports: { lighting: { outputMode, controls } } }) {
      const skipped: string[] = [];
      if (outputMode !== null && mode !== undefined && mode !== outputMode.mode) skipped.push(`output mode (${String(mode)}; set it from the keyboard)`);
      if (layers === undefined) return { image, skipped };
      const wake = layers as number[];
      const mask = wake.reduce((sum, layer) => sum + 2 ** layer, 0);
      if (outputMode === null) {
        if (mask !== controls.wake_layers) skipped.push("Magic layers (this keyboard does not support runtime wake-layer policy)");
        return { image, skipped };
      }
      const next = withPart(image, "wakeLayers", mask);
      return next ? { image: next, skipped, applied: [plural(wake.length, "Magic layer")] } : { image, skipped };
    },
  },
} satisfies WholeItem<"wakeLayers">;
