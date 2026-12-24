// Lighting rules and conditional scenes: what they show and when.
// Ours, not generated: see model/wire.ts.

import type { BleState } from "./device";
import type { LightingControls, LightingEffect, LightingLedId, LightingNodeId, LightingOutputMode } from "./lighting";

/** A conjunction of optional layer, battery and output-mode predicates. */
export interface LightingConditionSet {
  layer: LightingLayerCondition | undefined;
  battery: LightingBatteryCondition | undefined;
  /** Gate on the live output-mode policy. */
  output_mode: LightingOutputMode | undefined;
}

/** Active transport selected by `ConnectionStatus::decide_active`. */
export type LightingActiveTransport = "Usb" | "Ble" | "NoneActive";

/** Additive runtime conditional cell used by the extended endpoints. */
export interface LightingAdvancedConditionalSceneCell {
  cell: LightingConditionalSceneCell;
  connection: LightingConnectionCondition | undefined;
  effects: LightingEffectsCondition | undefined;
  layers: LightingLayersCondition | undefined;
  indicators: LightingIndicatorCondition | undefined;
}

/** Gate on one slot holding (or not holding) a stored bond, regardless of which profile is active. */
export interface LightingBondedSlotCondition {
  slot: number;
  bonded: boolean;
}

/** Gate on several layers at once, as bitmasks (bit N = layer N): every layer in `active` must be active and every layer in `inactive` must not be. */
export interface LightingLayersCondition {
  active: number;
  inactive: number;
}

/** Gate on the automatic split-transport selector. */
export interface LightingSplitTransportCondition {
  link: LightingSplitLink | undefined;
  force: LightingSplitForce | undefined;
}

/** Gate on the host's keyboard lock indicators. */
export interface LightingIndicatorCondition {
  num_lock: boolean | undefined;
  caps_lock: boolean | undefined;
  scroll_lock: boolean | undefined;
}

/** Gate on whether host mutations are currently unlocked. */
export interface LightingMaintenanceCondition {
  unlocked: boolean;
}

/** Gate on whether the extension band is rendering. */
export interface LightingEffectsCondition {
  enabled: boolean;
}

/** Link currently carrying split traffic. */
export type LightingSplitLink = "Wired" | "Ble";

/** Mutable ordered conditional-table status. */
export interface LightingRuntimeConditionalSceneStatus {
  revision: number;
  capacity: number;
  cell_len: number;
  chunk_capacity: number;
}

/** One immutable conditional effect compiled from keyboard configuration. */
export interface LightingConditionalSceneCell {
  conditions: LightingConditionSet;
  led_id: LightingLedId;
  effect: LightingEffect;
}

/** One tagged, length-delimited predicate body. */
export interface LightingPredicate {
  tag: number;
  body: number[];
}

/** Optional connection predicates. */
export interface LightingConnectionCondition {
  transport: LightingActiveTransport | undefined;
  profile: number | undefined;
  ble_state: BleState | undefined;
  bonded: LightingBondedSlotCondition | undefined;
  /** Gate on USB being plugged and routable, whether or not it is the active transport. */
  usb_connected: boolean | undefined;
}

/** Power source used by split renderers in `PoweredOnly` mode. */
export type LightingPoweredOnlyScope = "Authority" | "Local";

/** Volatile split-link selection override. */
export type LightingSplitForce = "Auto" | "Wired" | "Ble";

export interface LightingBatteryCondition {
  node: LightingNodeId;
  min_level: number | undefined;
  max_level: number | undefined;
  charge: LightingChargeCondition;
}

export interface LightingConditionalSceneStatus {
  topology_revision: number;
  cell_len: number;
  chunk_capacity: number;
  controls: LightingControls;
}

export interface LightingLayerCondition {
  layer: number;
  active: boolean;
}

export type LightingChargeCondition = "Any" | "Charging" | "Discharging" | "Unknown";
