// The lighting controls stored whole: on or off, brightness and background;
// how layer scenes combine; the effect program; the effect and the effect on
// top of it. Their file form is the lighting section's, which maps several of
// its keys onto them together (config/import-layout.ts), so they have no `file`.

import { mutableLighting } from "../lighting-state";
import type { WholeItem } from "./types";

export const layerPolicy = {
  kind: "layerPolicy",
  description: "How the lights of the layers that are on combine: the top layer's only, or each layer over the ones below.",
  capability: "lighting.scenes",
  read: {
    label: "lighting scene status",
    optional: true,
    run: async (session) => ({ value: (await session.lighting.scenes.sceneStatus()).policy }),
    empty: undefined,
    asked: true,
    fromReports: true,
  },
  write: (session, value) => session.lighting.scenes.setLayerPolicy(value).then(() => undefined),
  phase: "change",
  review: "lightingControls",
} satisfies WholeItem<"layerPolicy">;

export const lightingState = {
  kind: "lightingState",
  description: "Whether the lights are on, their brightness and the background colour.",
  capability: "lighting.state",
  read: { label: "lighting state", optional: false, run: async (session) => ({ value: mutableLighting(await session.lighting.state()) }), empty: undefined, asked: true, fromReports: true },
  write: (session, value) => session.lighting.setState(value).then(() => undefined),
  phase: "change",
  review: "lightingControls",
} satisfies WholeItem<"lightingState">;

/** Loaded before an effect that runs it is chosen: it comes before `extension`. */
export const program = {
  kind: "program",
  description: "The effect program the Custom effect runs.",
  capability: "lighting.program",
  read: { label: "effect program", optional: false, run: async (session) => ({ value: await session.lighting.readProgram() }), empty: undefined, asked: true },
  write: (session, value) => session.lighting.writeProgram(value).then(() => undefined),
  words: (value) => `The effect program (${value.length} bytes)`,
  phase: "change",
  review: "lightingControls",
} satisfies WholeItem<"program">;

export const extension = {
  kind: "extension",
  description: "The running effect: which one, its palette, value and speed.",
  capability: "lighting.extension",
  read: { label: "lighting extension", optional: true, run: async (session) => ({ value: (await session.lighting.extension()).state }), empty: undefined, asked: true, fromReports: true },
  write: (session, value) => session.lighting.setExtensionState(value).then(() => undefined),
  phase: "change",
  review: "lightingControls",
} satisfies WholeItem<"extension">;

export const extensionOverlay = {
  kind: "extensionOverlay",
  description: "The effect drawn on top of the running one; none when null.",
  capability: "lighting.extension",
  read: {
    label: "lighting extension layers",
    optional: true,
    run: async (session) => ({ value: (await session.lighting.extensionLayers()).overlay ?? null }),
    empty: undefined,
    asked: true,
    fromReports: true,
  },
  write: (session, value) => session.lighting.setExtensionLayers(value ?? undefined).then(() => undefined),
  phase: "change",
  nullIsValue: true,
  review: "lightingControls",
} satisfies WholeItem<"extensionOverlay">;
