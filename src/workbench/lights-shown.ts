// What the keyboard shows with one layer on, gathered from the workbench: the
// parts `lightColors` (model/lighting/compositor.ts) stacks for the board's
// Lights view: what you want, a waiting draft included. Pure.

import type { LightingBackgroundState } from "../model/lighting-types";
import { compositeScenes, type LitCell } from "../model/lighting/compositor";
import { statusLightLeds, statusLightOf, statusShownColor } from "../model/lighting/status-light";
import { maskHasLayer } from "../model/lighting/wake-layers";
import type { WorkbenchState } from "./state";

/** What runs in the two effect slots. */
export interface EffectsShown {
  effect: number;
  overlay: number | null;
  palette: number;
  /** The effects' own brightness; 0 is off. */
  value: number;
  speed: number;
  /** Each running effect's settings, where they have been read. */
  params: Array<{ effect: number; values: number[] }>;
  program: number[];
}

export interface LightsShown {
  /** Everything above the effects. */
  cells: Map<number, LitCell>;
  /** The lights' brightness; 0 is off. */
  brightness: number;
  background: LightingBackgroundState | null;
  /** Null on a keyboard without effects. */
  effects: EffectsShown | null;
}

/** Picked in the Lights panel and not yet applied: the board shows it. */
export interface Unapplied {
  effects?: Partial<EffectsShown>;
  lights?: { on: boolean; brightness: number };
}

export interface LightsAsked {
  unapplied?: Unapplied;
  layer: number;
  /** Light every status light set on the layer, as when what it shows is on. */
  status?: boolean;
}

export function lightsShown(state: WorkbenchState, { layer, status = false, unapplied }: LightsAsked): LightsShown {
  const image = state.want;
  const reports = state.reports.lighting;
  const device = state.reports.device;
  // A layer below the default one is shown as if it were the base: else the default's lights would cover it.
  const under = Math.min(image.defaultLayer, layer);
  const activeLayers = [under, layer];
  const waking = activeLayers.some((each) => maskHasLayer(image.wakeLayers, each));
  const stored = image.lightingState ?? reports.state;
  const picked = unapplied?.lights;
  const lighting = stored && picked ? { ...stored, output_enabled: picked.on, output_brightness: picked.brightness } : stored;
  const extension = reports.extension ? (image.extension ?? reports.extension.state) : null;
  const overlay = reports.extensionLayers ? (image.extensionOverlay ?? null) : null;
  const effects: EffectsShown | null = extension && {
    ...extension,
    overlay,
    params: [extension.effect, overlay].flatMap((effect) => {
      const values = effect === null ? undefined : image.effectParams?.[effect];
      return effect === null || !values ? [] : [{ effect, values }];
    }),
    program: image.program ?? [],
    ...unapplied?.effects,
  };
  const cells = compositeScenes(
    reports.compiledScenes,
    image.scenes,
    activeLayers,
    under,
    reports.compiledPolicy,
    image.layerPolicy ?? null,
    reports.conditionalScenes,
    new Map([[0, device.battery], [1, device.peripheralBattery]]),
    reports.outputMode && { ...reports.outputMode, wake_active: waking },
    {
      rules: image.runtimeConditionalScenes,
      connection: device.connection,
      indicators: device.ledIndicator,
      effectsEnabled: effects ? effects.value !== 0 : null,
      maintenanceMode: device.maintenanceMode,
      splitTransport: device.splitTransport,
    },
  );
  for (const led of status ? statusLightLeds(image.runtimeConditionalScenes, layer) : []) {
    const light = statusLightOf(image.runtimeConditionalScenes, layer, led);
    if (light) cells.set(led, { effect: { Solid: { color: statusShownColor(light) } }, source: "rule" });
  }
  const on = !lighting || lighting.output_enabled || waking;
  return {
    cells,
    brightness: on ? (lighting?.output_brightness ?? 255) : 0,
    background: lighting?.background ?? null,
    effects,
  };
}
