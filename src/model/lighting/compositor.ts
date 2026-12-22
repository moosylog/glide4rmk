// Read-only resolution of what the device is currently showing, computed
// client-side from the last-known state, down to each LED's colour at a time
// (`lightColors`). GetLayerState supplies every layer
// participating in resolution, so bindings and ActiveStack lighting can use
// the same complete set as the firmware.

import type { KeyAction } from "../action-types";
import type { BatteryStatus, DeviceReports } from "../device-state";
import type {
  LightingBackgroundState,
  LightingConditionalSceneCell,
  LightingEffect,
  LightingLayerPolicy,
  LightingOverlayCell,
  LightingOutputModeState,
  LightingRgb8,
  LightingSceneCell,
} from "../lighting-types";
import type { RuntimeLightingRule } from "./runtime-rule";
import { conditionalRuleMatches, runtimeConditionalRuleMatches } from "./firmware-rules";

export type LitSource =
  | "overlay"
  | "runtime-effective"
  | "runtime-active"
  | "runtime-default"
  | "compiled-effective"
  | "compiled-active"
  | "compiled-default"
  | "conditional"
  | "rule"
  | "output-mode"
  | "background";

export interface LitCell {
  effect: LightingEffect;
  source: LitSource;
}

function contributingLayers(
  activeLayers: number[],
  defaultLayer: number,
  policy: LightingLayerPolicy | null,
): number[] {
  const active = [...new Set([defaultLayer, ...activeLayers])].sort((a, b) => a - b);
  const effective = active.at(-1) ?? defaultLayer;
  if (policy !== "ActiveStack") return [effective];

  // This deliberately mirrors RMK's LayerScenes iterator: default first,
  // every other active layer in ascending precedence, effective last. A
  // non-zero default therefore must not be sorted among the active layers.
  return [
    defaultLayer,
    ...active.filter((layer) => layer !== defaultLayer && layer !== effective),
    ...(effective === defaultLayer ? [] : [effective]),
  ];
}

/** The keyboard's own condition rules (the editable table) and the reports
 *  they can test. A rule on something not reported here (for instance a bond
 *  table, or maintenance/split state on firmware that lacks the query) does
 *  not match: the host cannot see it. */
export interface RuleTable {
  rules: readonly RuntimeLightingRule[];
  connection: DeviceReports["connection"];
  indicators: DeviceReports["ledIndicator"];
  /** Whether the firmware's effects are rendering (their value is not 0); null when it has none. */
  effectsEnabled: boolean | null;
  /** Live maintenance state, when reported; null or absent when unknown. */
  maintenanceMode?: DeviceReports["maintenanceMode"];
  /** Live automatic split-selector state, when reported; null or absent when unknown. */
  splitTransport?: DeviceReports["splitTransport"];
}

/**
 * Per-LED composite of the addressable (non-background) lighting the device
 * should show: compiled scenes < runtime scene overrides < applied overlay <
 * the compiled condition rules < the editable ones (`table`), in the order the
 * firmware composes them. Each scene source chooses EffectiveOnly or ActiveStack.
 */
export function compositeScenes(
  compiledScenes: LightingSceneCell[],
  scenes: LightingSceneCell[],
  overlay: Record<number, LightingOverlayCell>,
  activeLayers: number[],
  defaultLayer: number,
  compiledPolicy: LightingLayerPolicy | null,
  runtimePolicy: LightingLayerPolicy | null,
  conditionalScenes: LightingConditionalSceneCell[] = [],
  batteries: ReadonlyMap<number, BatteryStatus> = new Map(),
  outputMode: LightingOutputModeState | null = null,
  table: RuleTable | null = null,
): Map<number, LitCell> {
  const out = new Map<number, LitCell>();

  const applySource = (
    cells: LightingSceneCell[],
    policy: LightingLayerPolicy | null,
    source: "compiled" | "runtime",
  ) => {
    const layers = contributingLayers(activeLayers, defaultLayer, policy);
    const effectiveLayer = Math.max(defaultLayer, ...activeLayers);
    for (const layer of layers) {
      const suffix =
        layer === effectiveLayer ? "effective" : layer === defaultLayer ? "default" : "active";
      for (const cell of cells)
        if (cell.layer === layer)
          out.set(cell.led_id, {
            effect: cell.effect,
            source: `${source}-${suffix}`,
          });
    }
  };

  applySource(compiledScenes, compiledPolicy, "compiled");
  applySource(scenes, runtimePolicy, "runtime");
  for (const cell of Object.values(overlay))
    out.set(cell.led_id, { effect: cell.effect, source: "overlay" });
  const preview = {
    activeLayers: new Set([defaultLayer, ...activeLayers]),
    batteries,
    outputMode: outputMode?.mode,
    connection: table?.connection ?? undefined,
    indicators: table?.indicators ?? undefined,
    effectsEnabled: table?.effectsEnabled ?? undefined,
    maintenanceUnlocked: table?.maintenanceMode?.enabled,
    splitTransport: table?.splitTransport ?? undefined,
  };
  for (const cell of conditionalScenes) {
    if (conditionalRuleMatches(cell, preview)) out.set(cell.led_id, { effect: cell.effect, source: "conditional" });
  }
  for (const rule of table?.rules ?? []) {
    if (runtimeConditionalRuleMatches(rule, preview)) out.set(rule.cell.led_id, { effect: rule.cell.effect, source: "rule" });
  }
  if (outputMode?.wake_active && outputMode.indicator) {
    const effect =
      outputMode.mode === "AlwaysOn"
        ? outputMode.indicator.always_on
        : outputMode.mode === "AlwaysOff"
          ? outputMode.indicator.always_off
          : outputMode.indicator.powered_only;
    out.set(outputMode.indicator.led_id, { effect, source: "output-mode" });
  }
  return out;
}

/**
 * The binding a key resolves to right now. RMK walks every active layer from
 * the highest index down and Transparent continues through that active set.
 */
export function effectiveAction(
  layers: KeyAction[][],
  activeLayers: number[],
  defaultLayer: number,
  index: number,
): KeyAction {
  const active = [...new Set([defaultLayer, ...activeLayers])].sort((a, b) => b - a);
  for (const layer of active) {
    const action = layers[layer]?.[index];
    if (action !== undefined && action !== "Transparent") return action;
  }
  return "No";
}

/** One source lighting a key, as "Why is this key lit?" lists it (ADR 0068). */
export type KeySource =
  /** The editable condition rules on this key: `count` of them. */
  | { kind: "status"; count: number }
  /** Condition rules compiled into the firmware on this key. */
  | { kind: "builtInStatus"; count: number }
  /** A try-out light (the overlay), until a restart. */
  | { kind: "tryOut"; effect: LightingEffect }
  /** The key's stored light on the layer. */
  | { kind: "layer"; layer: number; effect: LightingEffect }
  /** The firmware's own light for the key on the layer. */
  | { kind: "builtInLayer"; layer: number; effect: LightingEffect }
  /** The effect, under every key's own light. */
  | { kind: "effect" }
  /** The background, under everything. */
  | { kind: "background" };

export interface KeySourceParts {
  rules: readonly Pick<RuntimeLightingRule, "cell">[];
  builtInRules: readonly Pick<LightingConditionalSceneCell, "led_id">[];
  overlay: Readonly<Record<number, Pick<LightingOverlayCell, "effect">>>;
  scenes: readonly LightingSceneCell[];
  compiledScenes: readonly LightingSceneCell[];
  /** The effect is rendering (its value is not 0). */
  effectOn: boolean;
  backgroundOn: boolean;
}

/** What lights the key on `led` with `layer` shown, top first: each source
 *  covers the ones below it (the order `compositeScenes` composes them in).
 *  A status light shows only while its condition holds; the rest always. */
export function keySources(led: number, layer: number, parts: KeySourceParts): KeySource[] {
  const out: KeySource[] = [];
  const rules = parts.rules.filter((rule) => rule.cell.led_id === led).length;
  if (rules > 0) out.push({ kind: "status", count: rules });
  const builtIn = parts.builtInRules.filter((cell) => cell.led_id === led).length;
  if (builtIn > 0) out.push({ kind: "builtInStatus", count: builtIn });
  const tried = parts.overlay[led];
  if (tried) out.push({ kind: "tryOut", effect: tried.effect });
  const stored = parts.scenes.find((cell) => cell.layer === layer && cell.led_id === led);
  if (stored) out.push({ kind: "layer", layer, effect: stored.effect });
  const compiled = parts.compiledScenes.find((cell) => cell.layer === layer && cell.led_id === led);
  if (compiled) out.push({ kind: "builtInLayer", layer, effect: compiled.effect });
  if (parts.effectOn) out.push({ kind: "effect" });
  if (parts.backgroundOn) out.push({ kind: "background" });
  return out;
}

const BLACK: LightingRgb8 = { r: 0, g: 0, b: 0 };

/** Each channel at `level` of 255, rounded down as the firmware's `scale` does. */
function dimmed({ r, g, b }: LightingRgb8, level: number): LightingRgb8 {
  if (level >= 255) return { r, g, b };
  const channel = (value: number) => Math.floor((value * level) / 255);
  return { r: channel(r), g: channel(g), b: channel(b) };
}

/** What a key light shows at `timeMs` on the lighting clock, with the
 *  firmware's own timing (RMK's `BuiltinEffect::sample`). */
export function sampleEffect(effect: LightingEffect, timeMs: number): LightingRgb8 {
  if ("Solid" in effect) return effect.Solid.color;
  if ("Blink" in effect) {
    const { color, period_ms: period, phase_ms: phase, duty } = effect.Blink;
    if (period === 0 || duty >= 100) return color;
    const local = ((timeMs % period) + (phase % period)) % period;
    return local < Math.floor((period * duty) / 100) ? color : BLACK;
  }
  const { color, period_ms: period, phase_ms: phase, step_ms: step } = effect.Breathe;
  if (period < 2 || step === 0) return color;
  if (step >= period) return BLACK;
  const local = ((timeMs % period) + (phase % period)) % period;
  const at = Math.floor(local / step) * step;
  const half = Math.floor(period / 2);
  const level = at < half ? Math.floor((at * 255) / half) : Math.floor(((period - at) * 255) / (period - half));
  return dimmed(color, level);
}

/** The background as the key light it amounts to (RMK's `UniformBackground`). */
function backgroundEffect({ enabled, hue, saturation, value, speed, mode }: LightingBackgroundState): LightingEffect {
  const color = enabled ? backgroundColor(hue, saturation, value) : BLACK;
  if (mode !== "Breathe") return { Solid: { color } };
  const period_ms = 250 + Math.floor(((255 - speed) * 3750) / 255);
  return { Breathe: { color, period_ms, phase_ms: 0, step_ms: 16 } };
}

/** The firmware's integer HSV for the background: hue 0–255 round the wheel. */
function backgroundColor(hue: number, saturation: number, value: number): LightingRgb8 {
  if (saturation === 0) return { r: value, g: value, b: value };
  const region = Math.floor(hue / 43);
  const remainder = (hue - region * 43) * 6;
  const share = (amount: number) => Math.floor((value * (255 - amount)) / 255);
  const p = share(saturation);
  const q = share(Math.floor((saturation * remainder) / 255));
  const t = share(Math.floor((saturation * (255 - remainder)) / 255));
  const sectors = [[value, t, p], [q, value, p], [p, value, t], [p, q, value], [t, p, value], [value, p, q]];
  const [r, g, b] = sectors[Math.min(region, 5)];
  return { r, g, b };
}

/** Everything that decides the colours of one frame. */
export interface LightStack {
  /** The board's LED ids in the keyboard's slot order. */
  ledIds: readonly number[];
  /** Null on a keyboard without a background. */
  background: LightingBackgroundState | null;
  /** The effects' frame at this time (both slots, at their brightness), r, g, b
   *  per LED in slot order; it covers the background on every LED, dark ones
   *  too. Null on a keyboard without effects. */
  effects: Uint8Array | null;
  /** Everything above the effects (`compositeScenes`). */
  cells: ReadonlyMap<number, LitCell>;
  /** The lights' brightness, 0–255; 0 is off (`outputLevel`). */
  brightness: number;
}

/** The brightness everything shows at: 0 while the lights are off. The
 *  keyboard's `output_enabled` already counts a wake layer and power. */
export function outputLevel(state: { output_enabled: boolean; output_brightness: number }): number {
  return state.output_enabled ? state.output_brightness : 0;
}

/** Each LED's colour at `timeMs`, by LED id: background, effects, key lights,
 *  try-out lights, status lights and the output indicator, then brightness. */
export function lightColors(stack: LightStack, timeMs: number): Map<number, LightingRgb8> {
  const under = stack.background && !stack.effects ? sampleEffect(backgroundEffect(stack.background), timeMs) : BLACK;
  const out = new Map<number, LightingRgb8>();
  stack.ledIds.forEach((id, slot) => {
    const cell = stack.cells.get(id);
    let color = under;
    if (cell) color = sampleEffect(cell.effect, timeMs);
    else if (stack.effects) color = { r: stack.effects[slot * 3], g: stack.effects[slot * 3 + 1], b: stack.effects[slot * 3 + 2] };
    out.set(id, dimmed(color, stack.brightness));
  });
  return out;
}
