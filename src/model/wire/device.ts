// What a keyboard is and reports: its capabilities, identity, layout, links and batteries.
// Ours, not generated: see model/wire.ts.

import type { LedIndicator, ModifierCombination } from "./keys";
import type { LightingChanged } from "./lighting";

/** A decoded topic push (server → host), one variant per row of the topic table above: generated from it. */
export type TopicEvent =
  | { LayerChange: number } | { WpmUpdate: number } | { ConnectionChange: ConnectionStatus }
  | { SleepState: boolean } | { LedIndicatorChange: LedIndicator } | { BatteryStatusChange: BatteryStatus }
  | { LightingChange: LightingChanged } | { ModifierChange: ModifierCombination };

/** A key's outline rectangle in key-units. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A physical key in the keyboard's unified matrix. */
export interface MatrixPosition {
  row: number;
  col: number;
}

/** Active-mode split BLE latency policy. */
export interface SplitCentralLatencyPolicy {
  /** Maximum skipped connection events when USB power is present. */
  powered: number;
  /** Maximum skipped connection events when running on battery. */
  battery: number;
  /** Forced value for both power states; `None` restores automatic selection. */
  override_latency: number | undefined;
}

/** Battery status used for both status queries and event notifications. */
export type BatteryStatus = "Unavailable" | { Available: { charge_state: ChargeState; level: number | undefined } };

/** Charge state of the battery. */
export type ChargeState = "Charging" | "Discharging" | "Unknown";

/** Connection and advertising state of one BLE host or dongle profile. */
export type BleState = "Advertising" | "Connected" | "Inactive";

/** Connection state and bond of one BLE host or dongle profile. */
export interface BleStatus {
  state: BleState;
  /** Whether the profile holds a bond, independent of connection state. */
  bonded: boolean;
}

/** Connection type for the keyboard. */
export type ConnectionType = "Usb" | "Ble";

/** Current matrix key-press state as a bitmap. */
export interface MatrixState {
  pressed_bitmap: number[];
}

/** Current split BLE latency selection and its policy inputs. */
export interface SplitCentralLatencyState {
  policy: SplitCentralLatencyPolicy;
  /** Whether USB power is currently present. */
  powered: boolean;
  /** Value currently requested for the active split connection. */
  effective: number;
}

/** Device capabilities discovered during the connection handshake. */
export interface DeviceCapabilities {
  num_layers: number;
  num_rows: number;
  num_cols: number;
  num_encoders: number;
  max_combos: number;
  max_combo_keys: number;
  /** Macro slots, `GetMacro`/`SetMacro` index below this. */
  max_macros: number;
  /** Bytes of the buffer every macro shares, in the postcard encoding `GetMacro`/`SetMacro` carry, each slot costing its length prefix. */
  macro_space_size: number;
  /** Whether `SetMacro` persists; a firmware without storage serves its compiled-in macros read-only. */
  macros_writable: boolean;
  max_morses: number;
  max_patterns_per_key: number;
  max_forks: number;
  storage_enabled: boolean;
  lighting_enabled: boolean;
  is_split: boolean;
  num_split_peripherals: number;
  ble_enabled: boolean;
  /** Host profiles, indexed from 0; excludes the dongle profile. */
  num_ble_profiles: number;
  /** Maximum simultaneous BLE host and dongle connections. */
  max_connections: number;
  /** Index of the dongle profile; `None` without dongle support. */
  dongle_profile: number | undefined;
  max_payload_size: number;
  /** Worst-case keys per `GetKeymapBulk` page; paces pipelined reads. */
  max_bulk_keys: number;
  /** Worst-case combos/morses per `GetComboBulk`/`GetMorseBulk` page; paces pipelined reads. */
  max_bulk_items: number;
  bulk_transfer_supported: boolean;
}

/** Device identity for display and per-device host profiles. */
export interface DeviceInfo {
  rmk_version: FirmwareVersion;
  vendor_id: number;
  product_id: number;
  manufacturer: string;
  product_name: string;
  serial_number: string;
}

/** Human-readable identity of the firmware build. */
export interface BuildInfo {
  label: string;
}

/** Live and compiled-default host maintenance policy. */
export interface MaintenanceMode {
  enabled: boolean;
  default_enabled: boolean;
}

/** One encoder's placement within a variant: a fixed 1u knob, so just its center: never resized or L-shaped. */
export interface Encoder {
  id: number;
  x: number;
  y: number;
  pivot: Region | undefined;
}

/** One key's placement: matrix position, outline `rect` (center + size), rotation, and an optional second rectangle for L-shaped keys (ISO/big-ass Enter). */
export interface Key {
  row: number;
  col: number;
  rect: Rect;
  r: number;
  rect2: Rect | undefined;
  /** The rotation region that placed this key: editor metadata only; `rect`/`r` already carry the final geometry. */
  pivot: Region | undefined;
}

/** One render variant (e.g. ANSI / ISO): its own keys and encoders. */
export interface Variant {
  name: string;
  keys: Key[];
  encoders: Encoder[];
}

/** Protocol version advertised during the connection handshake. */
export interface ProtocolVersion {
  major: number;
  minor: number;
}

/** Requested split-transport selection policy. */
export type SplitTransportForce = "Auto" | "Wired" | "Ble";

/** Snapshot of the split-transport selector. */
export interface SplitTransportState {
  /** The board runs an automatic wired/BLE selection policy. */
  auto: boolean;
  /** The volatile forced selection currently applied. */
  forced: SplitTransportForce;
  /** The debounced cable-detect input, independent of any force. */
  cable_detected: boolean;
  /** The transport the split link currently selects. */
  wired_active: boolean;
}

/** Status of a single split peripheral. */
export interface PeripheralStatus {
  connected: boolean;
  battery: BatteryStatus;
}

/** The authoring rotation region (KLE's `(r, rx, ry)` cluster triple) a key or encoder was placed by, in the same flat frame as `rect` centers. */
export interface Region {
  deg: number;
  px: number;
  py: number;
}

/** The decoded physical layout: one entry per render variant. */
export interface LayoutInfo {
  default_variant: number;
  variants: Variant[];
}

/** USB device lifecycle. `Suspended` is distinct from `Configured` because the bus is enumerated but transmission is gated on remote wakeup: the first key still needs to reach the USB writer to trigger that wakeup. */
export type UsbState = "Disabled" | "Enabled" | "Configured" | "Suspended";

/** Unified connection status: the single source of truth for transport availability and routing. */
export interface ConnectionStatus {
  usb: UsbState;
  /** Every host profile, then the dongle profile when there is one, indexed by profile number. */
  ble: BleStatus[];
  /** The profile that carries input when BLE is the active transport. */
  selected: number;
  /** Tiebreaker when both transports are ready. */
  preferred: ConnectionType;
}

/** Version of the `rmk` crate baked into the firmware, so hosts can key version-specific behavior off the library release, not the user's app. */
export interface FirmwareVersion {
  major: number;
  minor: number;
  patch: number;
}
