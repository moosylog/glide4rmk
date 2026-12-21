// What the keyboard said about itself, as the workbench keeps it: its lighting
// reports (counters, names, ranges, the overlay it holds) and its device
// reports (power, links, layers on, LEDs and modifiers). Never drafted, never
// sent, outside the history; changed only by the one `reported` action, with
// the part a report carries (docs/adr/0032-workbench-state-groups.md). A new
// report is a field here, never a new action kind. Pure.

import type {
  LightingConditionalSceneCell,
  LightingControls,
  LightingExtension,
  LightingExtensionLayers,
  LightingExtensionParam,
  LightingLayerPolicy,
  LightingOutputModeState,
  LightingOverlayCell,
  LightingSceneCell,
  LightingState,
} from "./wire";
import type { RuntimeLightingRule } from "./lighting/runtime-rule";
import type { DeviceReports } from "./device-state";

/** Parameter lists as last read from the keyboard, keyed by effect index. An
 *  effect is absent until its first read; an empty list means it has no
 *  parameters, which is also how firmware without the parameter surface is
 *  recorded (the read failed). Several are held because the pack can render a
 *  base and an overlay effect, each with its own. */
export type ExtensionParamSet = Record<number, LightingExtensionParam[]>;

/** The lighting reports, as the keyboard last gave them (ADR 0058). What you
 *  want of them (on, brightness, background, wake layers, the effect, its
 *  parameters) is in `want`; read both through the selectors in workbench/wanted.ts. */
export interface LightingReports {
  state: LightingState | null;
  outputMode: LightingOutputModeState | null;
  controls: LightingControls;
  /** Extension-effects discovery and the effect the keyboard runs; null when unsupported. */
  extension: LightingExtension | null;
  extensionLayers: LightingExtensionLayers | null;
  params: ExtensionParamSet;
  /** Immutable firmware defaults, kept apart from the editable scene cells. */
  compiledScenes: LightingSceneCell[];
  /** Conditional firmware rules compiled from keyboard.toml. */
  conditionalScenes: LightingConditionalSceneCell[];
  /** How the compiled scenes combine; null without layer scenes. */
  compiledPolicy: LightingLayerPolicy | null;
  /** The overlay as last known on the keyboard, keyed by LED id. */
  overlay: Record<number, LightingOverlayCell>;
}

export interface Reports {
  lighting: LightingReports;
  device: DeviceReports;
}

/** A lighting read: the state and overlay always; the rest where the keyboard has it. */
export interface LightingRead {
  state: LightingState;
  outputMode?: LightingOutputModeState | null;
  overlay: LightingOverlayCell[];
  /** Present only when the keyboard keeps layer scenes. */
  scenes?: LightingSceneCell[];
  /** Present only when the keyboard has a lighting extension. */
  extension?: LightingExtension | null;
  extensionLayers?: LightingExtensionLayers | null;
  /** Present only when the keyboard has a mutable conditional table. */
  runtimeConditional?: RuntimeLightingRule[];
}

/** The part a report carries. `device`: the device reports it changes (only
 *  those that differ change the state); `layers`: the layer report, whose
 *  default layer is stored and whose active layers are reported; `lighting`: a
 *  lighting read; `state`: the lighting state alone (after a send or
 *  a realtime write); `params`: one effect's parameters read. */
export type ReportedPart =
  | { kind: "device"; device: Partial<DeviceReports> }
  | { kind: "layers"; defaultLayer: number; activeLayers: number[]; complete: boolean }
  | ({ kind: "lighting" } & LightingRead)
  | { kind: "state"; state: LightingState }
  | { kind: "params"; effect: number; items: LightingExtensionParam[] };

/** The lighting reports, as screens and io read them. */
export function lightingReportsOf(state: { readonly reports: Reports }): LightingReports {
  return state.reports.lighting;
}

/** The lighting reports with `parts` as the keyboard now gives them. */
export function withLightingReports<S extends { readonly reports: Reports }>(state: S, parts: Partial<LightingReports>): S {
  return { ...state, reports: { ...state.reports, lighting: { ...state.reports.lighting, ...parts } } };
}
