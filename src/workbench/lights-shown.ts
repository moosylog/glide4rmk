// What the board under Lights shows with one layer on: what you want, a waiting
// draft included, and only the open tab's kind of light, so they never overlap.
// Each light keeps its own effect and timing.
// The parts are those `lightColors` (model/lighting/compositor.ts) stacks. Pure.

import type { LightingBackgroundState, LightingEffect } from "../model/lighting-types";
import { compositeScenes, type LitCell } from "../model/lighting/compositor";
import { shownEffect } from "../model/lighting/status-cards";
import { statusLightLeds } from "../model/lighting/status-light";
import { keyCards } from "../model/lighting/status-match";
import { maskHasLayer } from "../model/lighting/wake-layers";
import type { LightsTab } from "./properties-tabs";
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
  /** A light whose timing is being typed. It counts until what you want changes
   *  from `base`; with `replaces`, only on a key showing that effect. */
  typed?: { base: WorkbenchState["want"]; leds: readonly number[]; effect: LightingEffect; replaces?: LightingEffect };
}

export interface LightsAsked {
  unapplied?: Unapplied;
  layer: number;
  /** The open tab: "all" the effects and background, "key" the key colors,
   *  "status" the status lights. */
  tab: LightsTab;
}

export function lightsShown(state: WorkbenchState, { layer, tab, unapplied }: LightsAsked): LightsShown {
  const image = state.want;
  const reports = state.reports.lighting;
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
  const stack = { activeLayers, under };
  const cells =
    tab === "key"
      ? keyColors(state, stack)
      : tab === "status"
        ? statusLights(state, stack, { layer, waking, effectsEnabled: effects ? effects.value !== 0 : null })
        : new Map<number, LitCell>();
  const typed = unapplied?.typed;
  if (tab !== "all" && typed?.base === image) {
    for (const led of typed.leds) {
      const cell = cells.get(led);
      if (typed.replaces && JSON.stringify(cell?.effect) !== JSON.stringify(typed.replaces)) continue;
      cells.set(led, { source: cell?.source ?? "runtime-effective", effect: typed.effect });
    }
  }
  const on = !lighting || lighting.output_enabled || waking;
  return {
    cells,
    brightness: on ? (lighting?.output_brightness ?? 255) : 0,
    background: tab === "all" ? (lighting?.background ?? null) : null,
    effects: tab === "all" ? effects : null,
  };
}

interface LayerStack {
  activeLayers: number[];
  under: number;
}

function keyColors({ want, reports }: WorkbenchState, { activeLayers, under }: LayerStack): Map<number, LitCell> {
  return compositeScenes(reports.lighting.compiledScenes, want.scenes, activeLayers, under, reports.lighting.compiledPolicy, want.layerPolicy ?? null);
}

/** The lights that follow the keyboard's state, and every status light set on
 *  the layer lit, as when what it shows is on. */
function statusLights(
  { want, reports: { lighting, device } }: WorkbenchState,
  { activeLayers, under }: LayerStack,
  { layer, waking, effectsEnabled }: { layer: number; waking: boolean; effectsEnabled: boolean | null },
): Map<number, LitCell> {
  const rules = want.runtimeConditionalScenes;
  const cells = compositeScenes(
    [],
    [],
    activeLayers,
    under,
    null,
    null,
    lighting.conditionalScenes,
    new Map([[0, device.battery], [1, device.peripheralBattery]]),
    lighting.outputMode && { ...lighting.outputMode, wake_active: waking },
    {
      rules,
      connection: device.connection,
      indicators: device.ledIndicator,
      effectsEnabled,
      maintenanceMode: device.maintenanceMode,
      splitTransport: device.splitTransport,
    },
  );
  for (const led of statusLightLeds(rules, layer)) {
    const [light] = keyCards(rules, layer, led);
    if (light) cells.set(led, { effect: shownEffect(light), source: "rule" });
  }
  return cells;
}
