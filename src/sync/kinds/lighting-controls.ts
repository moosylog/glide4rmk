// The lighting controls stored whole: on or off, brightness and background;
// how layer scenes combine; the effect program; the effect and the effect on
// top of it. Each has its keys of a file's lighting section (`place`), but the
// effect program, which no file keeps; a change to the effect, the effect on
// top or an effect's settings is reported once, as the effect.

import { sameValue } from "../../model/deep-equal";
import { mutableLighting } from "../lighting-state";
import { withPart } from "./indexed";
import type { WholeItem } from "./types";
import type { LightingExtensionState, LightingMutableState } from "../../model/wire";
import { about, choice, exactly, flag, integer, list, nullable, object } from "../../model/schema";

const BYTE = integer(0, 0xff);
const LEVEL = integer(0);

export const layerPolicy = {
  kind: "layerPolicy",
  description: "How the lights of the layers that are on combine: the top layer's only, or each layer over the ones below.",
  schema: choice(["EffectiveOnly", "ActiveStack"]),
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
  place: {
    section: "lighting",
    keys: ["scene_policy"],
    at: 3,
    name: "the scene policy",
    out: (image) => ({ scene_policy: image.layerPolicy }),
    into(image, { scene_policy: value }) {
      const next = image.layerPolicy !== undefined && value !== undefined ? withPart(image, "layerPolicy", value as typeof image.layerPolicy) : null;
      return next ? { image: next, applied: ["scene policy"] } : { image };
    },
  },
} satisfies WholeItem<"layerPolicy">;

export const lightingState = {
  kind: "lightingState",
  description: "Whether the lights are on, their brightness and the background colour.",
  schema: exactly<LightingMutableState>()(
    object({
      output_enabled: flag(),
      output_brightness: LEVEL,
      background: object({ enabled: flag(), hue: LEVEL, saturation: LEVEL, value: LEVEL, speed: LEVEL, mode: choice(["Solid", "Breathe"]) }),
    }),
  ),
  capability: "lighting.state",
  read: { label: "lighting state", optional: false, run: async (session) => ({ value: mutableLighting(await session.lighting.state()) }), empty: undefined, asked: true, fromReports: true },
  write: (session, value) => session.lighting.setState(value).then(() => undefined),
  phase: "change",
  review: "lightingControls",
  place: {
    section: "lighting",
    keys: ["brightness", "background"],
    at: 1,
    name: "the brightness and background",
    // The keyboard's lighting state with the controls you want.
    out(image, { lighting: { state } }) {
      const lit = state && { ...state, ...image.lightingState };
      return lit ? { brightness: lit.output_brightness, background: lit.background } : {};
    },
    into(image, { brightness, background }) {
      const live = image.lightingState;
      if (!live || brightness === undefined || (brightness === live.output_brightness && sameValue(background, live.background))) return { image };
      const lightingState = { output_enabled: live.output_enabled, output_brightness: brightness as number, background: background as typeof live.background };
      return { image: { ...image, lightingState }, applied: ["background"] };
    },
  },
} satisfies WholeItem<"lightingState">;

/** Loaded before an effect that runs it is chosen: it comes before `extension`. */
export const program = {
  kind: "program",
  description: "The effect program the Custom effect runs.",
  schema: about(list(BYTE), "The program's bytes."),
  capability: "lighting.program",
  read: { label: "effect program", optional: false, run: async (session) => ({ value: await session.lighting.readProgram() }), empty: undefined, asked: true },
  write: (session, value) => session.lighting.writeProgram(value).then(() => undefined),
  words: (value) => (value.length ? `The effect program (${value.length} bytes)` : "The effect program, removed"),
  phase: "change",
  review: "lightingControls",
} satisfies WholeItem<"program">;

export const extension = {
  kind: "extension",
  description: "The running effect: which one, its palette, value and speed.",
  schema: exactly<LightingExtensionState>()(object({ effect: integer(0), palette: integer(0), value: LEVEL, speed: LEVEL })),
  capability: "lighting.extension",
  read: { label: "lighting extension", optional: true, run: async (session) => ({ value: (await session.lighting.extension()).state }), empty: undefined, asked: true, fromReports: true },
  write: (session, value) => session.lighting.setExtensionState(value).then(() => undefined),
  phase: "change",
  review: "lightingControls",
  place: {
    section: "lighting",
    keys: ["effects"],
    at: 6,
    name: "the effect",
    // The effect you want where the keyboard reports one.
    out: (image, { lighting: { extension: report } }) => ({ effects: report ? (image.extension ?? report.state) : undefined }),
    into(image, { effects }) {
      const next = effects && image.extension !== undefined ? withPart(image, "extension", effects as typeof image.extension) : null;
      return next ? { image: next, joins: "effect" } : { image };
    },
  },
} satisfies WholeItem<"extension">;

export const extensionOverlay = {
  kind: "extensionOverlay",
  description: "The effect drawn on top of the running one; none when null.",
  schema: nullable(integer(0)),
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
  place: {
    section: "lighting",
    keys: ["overlay"],
    at: 7,
    name: "the effect on top",
    out: (image, { lighting: { extensionLayers: report } }) => ({
      overlay: report ? (image.extensionOverlay !== undefined ? (image.extensionOverlay ?? undefined) : report.overlay) : undefined,
    }),
    // Only with the effect the file sets, on a keyboard that layers effects.
    into(image, { effects, overlay }) {
      const layered = effects && image.extension !== undefined && image.extensionOverlay !== undefined;
      const next = layered ? withPart(image, "extensionOverlay", (overlay as number | undefined) ?? null) : null;
      return next ? { image: next, joins: "effect" } : { image };
    },
  },
  phase: "change",
  nullIsValue: true,
  review: "lightingControls",
} satisfies WholeItem<"extensionOverlay">;
