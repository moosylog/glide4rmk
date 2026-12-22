// What the keyboard shows with one layer on, gathered from the workbench: the
// parts `lightColors` (model/lighting/compositor.ts) stacks for the board's
// Lights view. Read from what you want, or from what the keyboard holds now;
// the two differ while a draft waits. Pure.

import type { LightingBackgroundState } from "../model/lighting-types";
import { compositeScenes, type LitCell } from "../model/lighting/compositor";
import { previewReports, type PreviewCondition } from "../model/lighting/preview-conditions";
import { maskHasLayer } from "../model/lighting/wake-layers";
import { same } from "../model/deep-equal";
import { tryOutOf } from "../model/link-state";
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

export interface LightsAsked {
  layer: number;
  /** "want": with your changes; "base": on the keyboard now. */
  source: "want" | "base";
  preview?: ReadonlySet<PreviewCondition>;
}

const NOTHING: ReadonlySet<PreviewCondition> = new Set();

export function lightsShown(state: WorkbenchState, { layer, source, preview = NOTHING }: LightsAsked): LightsShown {
  const image = state[source];
  const reports = state.reports.lighting;
  const device = previewReports(state.reports.device, preview, image.runtimeConditionalScenes);
  // A layer below the default one is shown as if it were the base: else the default's lights would cover it.
  const under = Math.min(image.defaultLayer, layer);
  const activeLayers = [under, layer];
  const waking = activeLayers.some((each) => maskHasLayer(image.wakeLayers, each));
  const lighting = image.lightingState ?? reports.state;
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
  };
  const cells = compositeScenes(
    reports.compiledScenes,
    image.scenes,
    source === "want" ? tryOutOf(state) : reports.overlay,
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
  const on = !lighting || lighting.output_enabled || waking;
  return {
    cells,
    brightness: on ? (lighting?.output_brightness ?? 255) : 0,
    background: lighting?.background ?? null,
    effects,
  };
}

/** Whether your changes would look different from what the keyboard shows now. */
export function lightsDiffer(state: WorkbenchState, asked: Omit<LightsAsked, "source">): boolean {
  if (state.want === state.base) return false;
  const view = (source: "want" | "base") => {
    const shown = lightsShown(state, { ...asked, source });
    return { ...shown, cells: [...shown.cells].sort(([a], [b]) => a - b).map(([led, cell]) => [led, cell.effect]) };
  };
  return !same(view("want"), view("base"));
}
