// Lighting: LEDs, effects, scenes, the background and the firmware's own effects.
// Ours, not generated: see model/wire.ts.

import type { LightingPoweredOnlyScope } from "./lighting-rules";

/** Authoritative mutable state and optimistic-concurrency revision. */
export interface LightingState {
  revision: number;
  output_enabled: boolean;
  output_brightness: number;
  background: LightingBackgroundState;
  overlay_len: number;
}

/** Authoritative output policy plus the inputs that determine whether the LEDs are physically enabled right now. */
export interface LightingOutputModeState {
  mode: LightingOutputMode;
  powered: boolean;
  wake_active: boolean;
  effective_enabled: boolean;
  powered_only_scope: LightingPoweredOnlyScope;
  cycle_user_action: number | undefined;
  /** Layers that wake lighting while held, as a bitmask. */
  wake_layers: number;
  indicator: LightingOutputModeIndicator | undefined;
}

/** Best-effort invalidation marker. */
export type LightingChanged = undefined;

/** Board-global Q8.8 point in key-pitch units. */
export interface LightingPoint3 {
  x: number;
  y: number;
  z: number;
}

/** Bounded set of standard effects understood by the RMK lighting engine. */
export type LightingEffect =
  | { Solid: { color: LightingRgb8 } }
  | { Blink: { color: LightingRgb8; period_ms: number; phase_ms: number; duty: number } }
  | { Breathe: { color: LightingRgb8; period_ms: number; phase_ms: number; step_ms: number } };

/** Built-in effects accepted by this firmware. */
export type LightingEffectFlags = number;

/** Configured status LED and its mode-specific effects. */
export interface LightingOutputModeIndicator {
  led_id: LightingLedId;
  always_on: LightingEffect;
  always_off: LightingEffect;
  powered_only: LightingEffect;
}

/** Current selection of the firmware's animated extension band. */
export interface LightingExtensionState {
  effect: number;
  palette: number;
  value: number;
  speed: number;
}

/** Device-independent linear RGB sample. */
export interface LightingRgb8 {
  r: number;
  g: number;
  b: number;
}

/** Distinct-effect style pool limits and current occupancy for the mutable layer-scene table. */
export interface LightingSceneStyleStatus {
  /** Current `LightingState::revision`; scene mutations advance it. */
  revision: number;
  /** Maximum distinct effects the scene style pool holds at once. */
  capacity: number;
  /** Distinct effects currently held in the scene style pool. */
  style_len: number;
}

/** Extension-effects discovery: name-list sizes plus the live selection, revision-pinned like every other lighting mutation surface. */
export interface LightingExtension {
  revision: number;
  effect_count: number;
  palette_count: number;
  state: LightingExtensionState;
}

/** Identity of a lighting processor, such as one half of a split keyboard. */
export type LightingNodeId = number;

/** Identity of one physical output owned by a lighting node. */
export type LightingOutputId = number;

/** Key/layer controls that gate the configured lighting presentation. */
export interface LightingControls {
  output_toggle_user_action: number | undefined;
  /** Layers that wake lighting while held, as a bitmask. */
  wake_layers: number;
}

/** Occupancy of the immutable board-compiled layer-scene source. */
export interface LightingCompiledSceneStatus {
  topology_revision: number;
  scene_len: number;
  /** Composition policy of the immutable compiled source. */
  policy: LightingLayerPolicy;
  chunk_capacity: number;
}

/** One durable scene cell: an effect bound to a stable LED on one layer. */
export interface LightingSceneCell {
  layer: number;
  led_id: LightingLedId;
  effect: LightingEffect;
}

/** One named semantic zone. */
export interface LightingZone {
  id: LightingZoneId;
  name: string;
}

/** One real key in RMK's logical matrix. */
export interface LightingMatrixPosition {
  row: number;
  col: number;
}

/** One semantic light. It may have key association, explicit geometry, both, or neither. */
export interface LightingLed {
  id: LightingLedId;
  key: LightingMatrixPosition | undefined;
  position: LightingPoint3 | undefined;
  /** Span into the flat zone-membership table. */
  zone_start: number;
  zone_len: number;
}

/** One transient overlay cell addressed by stable LED identity. */
export interface LightingOverlayCell {
  led_id: LightingLedId;
  effect: LightingEffect;
  /** Relative lifetime. `None` lasts until unset, clear, or reboot; `Some(0)` is invalid. */
  ttl_ms: number | undefined;
}

/** One tunable parameter advertised by an extension effect: its static descriptor plus the source's live value. */
export interface LightingExtensionParam {
  name: string;
  min: number;
  max: number;
  default: number;
  value: number;
}

/** Optional capabilities beyond the mandatory state/topology surface. */
export type LightingFeatureFlags = number;

/** Optional second effect layered over the primary extension selection. */
export interface LightingExtensionLayers {
  revision: number;
  overlay: number | undefined;
}

/** Persistent policy selected by the board's configured cycle action. */
export type LightingOutputMode = "AlwaysOn" | "AlwaysOff" | "PoweredOnly";

/** Positive Q8.8 key dimensions in key-pitch units. */
export interface LightingKeySize {
  width: number;
  height: number;
}

/** Scene limits and current occupancy. */
export interface LightingSceneStatus {
  /** Current `LightingState::revision`; scene mutations advance it. */
  revision: number;
  /** Maximum stored scene cells. */
  capacity: number;
  scene_len: number;
  policy: LightingLayerPolicy;
  /** Cells per `GetLightingScenes` page and per replacement chunk. */
  chunk_capacity: number;
}

/** Shared physical-key geometry consumed by lighting, displays, and hosts. */
export interface LightingPhysicalKey {
  matrix: LightingMatrixPosition;
  center: LightingPoint3;
  size: LightingKeySize;
  /** Clockwise rotation in hundredths of one degree. */
  rotation: number;
}

/** Stable identity of one semantic lighting zone. */
export type LightingZoneId = number;

/** Stable, board-wide identity of one independently controllable light. */
export type LightingLedId = number;

/** Stable-light to physical-address mapping. */
export interface LightingRoute {
  led_id: LightingLedId;
  node: LightingNodeId;
  output: LightingOutputId;
  physical_index: number;
}

/** Static limits and topology identity for a lighting-enabled device. */
export interface LightingCapabilities {
  topology_revision: number;
  /** Real logical matrix keys, including keys without measured geometry. */
  logical_key_count: number;
  physical_key_count: number;
  led_count: number;
  zone_count: number;
  zone_membership_count: number;
  output_count: number;
  route_count: number;
  overlay_capacity: number;
  page_capacity: number;
  overlay_chunk_capacity: number;
  features: LightingFeatureFlags;
  effects: LightingEffectFlags;
}

/** The effect program a board's extension effects run, as loaded. */
export interface LightingProgramStatus {
  /** Largest program the board accepts, in bytes. */
  capacity: number;
  /** Length of the loaded program; `0` when none is loaded. */
  len: number;
  /** CRC-32 (IEEE) of the loaded program. */
  crc: number;
}

/** VIA-compatible designated background. */
export interface LightingBackgroundState {
  enabled: boolean;
  hue: number;
  saturation: number;
  value: number;
  speed: number;
  mode: LightingBackgroundMode;
}

/** Which extension name list a page request addresses. */
export type LightingExtensionNameKind = "Effects" | "Palettes";

/** Wire mirror of the engine's layer composition policy. */
export type LightingLayerPolicy = "EffectiveOnly" | "ActiveStack";

export interface LightingMutableState {
  output_enabled: boolean;
  output_brightness: number;
  background: LightingBackgroundState;
}

export type LightingBackgroundMode = "Solid" | "Breathe";
