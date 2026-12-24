// Pointing devices and their layer modes.
// Ours, not generated: see model/wire.ts.

import type { HidKeyCode, KeyCode } from "./keys";

/** Configuration for caret mode */
export interface CaretConfig {
  /** Disable X axis in caret mode. */
  disable_x: boolean;
  /** Disable y axis in caret mode. */
  disable_y: boolean;
  /** Invert X axis. */
  invert_x: boolean;
  /** Invert Y axis. */
  invert_y: boolean;
  /** Threshold for accumulated motion. */
  threshold: number;
  /** Keycode to emit for up rotation. */
  keycode_up: HidKeyCode;
  /** Keycode to emit for down rotation. */
  keycode_down: HidKeyCode;
  /** Keycode to emit for left rotation. */
  keycode_left: HidKeyCode;
  /** Keycode to emit for right rotation. */
  keycode_right: HidKeyCode;
}

/** Configuration for cursor mode */
export interface CursorConfig {
  /** Multiplier for X axis. Higher = more output per unit of motion. 0 disables X. */
  multiplier_x: number;
  /** Multiplier for Y axis. Higher = more output per unit of motion. 0 disables Y. */
  multiplier_y: number;
  /** Divisor for X axis, so the cursor can be slower than the sensor, e.g. 2/3 with `multiplier_x: 2, divisor_x: 3`. */
  divisor_x: number;
  /** Divisor for Y axis. 0 disables Y. */
  divisor_y: number;
  /** Invert X axis movement. */
  invert_x: boolean;
  /** Invert Y axis movement. */
  invert_y: boolean;
}

/** Configuration for cursor mode with a remapped primary device button. */
export interface CursorRemapConfig {
  /** Motion behaves exactly as it does in cursor mode. */
  cursor: CursorConfig;
  /** Mouse-button mask emitted while the device's primary button is down. */
  primary_button: number;
}

/** Configuration for drag mode */
export interface DragConfig {
  /** Motion behaves exactly as it does in cursor mode. */
  cursor: CursorConfig;
  /** Device button whose press toggles the latch, as a bit mask in the HID mouse report's button order (bit 0 is the primary button). */
  toggled_by: number;
  /** Button held while the latch is engaged, in the same bit order. */
  latches: number;
}

/** Configuration for keypad mode */
export interface KeypadConfig {
  /** Disable X-axis key output. */
  disable_x: boolean;
  /** Disable Y-axis key output. */
  disable_y: boolean;
  /** Invert X-axis direction. */
  invert_x: boolean;
  /** Invert Y-axis direction. */
  invert_y: boolean;
  /** Accumulated X motion required per emitted key tap. */
  threshold_x: number;
  /** Accumulated Y motion required per emitted key tap. */
  threshold_y: number;
  /** Keycode emitted by upward motion. */
  keycode_up: HidKeyCode;
  /** Keycode emitted by downward motion. */
  keycode_down: HidKeyCode;
  /** Keycode emitted by leftward motion. */
  keycode_left: HidKeyCode;
  /** Keycode emitted by rightward motion. */
  keycode_right: HidKeyCode;
  /** Keycode emitted on a primary device tap. */
  keycode_tap: HidKeyCode;
}

/** Configuration for press mode */
export interface PressConfig {
  /** Motion behaves exactly as it does in cursor mode. */
  cursor: CursorConfig;
  /** Button held while a finger is present, as a bit mask in the HID mouse report's button order (bit 0 is the primary button). */
  holds: number;
}

/** Configuration for sniper (precision) mode */
export interface SniperConfig {
  /** Multiplier for both axes. Higher = more output per unit of motion. */
  multiplier: number;
  /** Divisor for both axes. Higher = slower, more precise movement. */
  divisor: number;
  /** Invert X axis movement. */
  invert_x: boolean;
  /** Invert Y axis movement. */
  invert_y: boolean;
}

/** Every pad's behavior, as one replaceable unit. */
export interface PointingConfig {
  /** Bumped by the device on every accepted write, so a host that read a stale copy is told to re-read instead of clobbering another's edit. */
  revision: number;
  /** Valid entries in `devices`. */
  device_count: number;
  devices: PointingDeviceConfig[];
  /** Valid entries in `overrides`. */
  override_count: number;
  overrides: PointingLayerOverride[];
}

/** How motion becomes scrolling: the vertical wheel and the horizontal pan. */
export interface ScrollConfig {
  /** Made from Y, or V. Motion +Y scrolls up unless inverted. */
  wheel: ScrollAxis;
  /** Made from X, or H. */
  pan: ScrollAxis;
}

/** How one scroll output, the wheel or pan, is made from its input axis. */
export interface ScrollAxis {
  /** Higher = more output per unit of motion. 0 disables this output. */
  multiplier: number;
  /** Higher = slower. 0 disables this output. */
  divisor: number;
  /** Reverse the direction. */
  invert: boolean;
}

/** One auto mouse layer entry in a transport- and storage-friendly form. */
export interface AutoMouseLayerConfig {
  device_id: number | undefined;
  target_layer: number;
  timeout_ms: number;
  threshold: number;
  deactivate_on_key: boolean;
  extra_mouse_keys: KeyCode[];
  reset_timeout_on_key: boolean;
}

/** Optional pointing features supported by the running firmware. */
export interface PointingCapabilities {
  mode_flags: number;
}

/** Pointing mode determines how raw XY motion is interpreted */
export type PointingMode =
  | { Cursor: CursorConfig } | { Scroll: ScrollConfig } | { Sniper: SniperConfig } | { Caret: CaretConfig }
  | { Drag: DragConfig } | { Press: PressConfig } | { Keypad: KeypadConfig } | { CursorRemap: CursorRemapConfig };

/** The complete auto mouse layer table and the firmware's compiled capacity. */
export interface AutoMouseLayerConfigState {
  capacity: number;
  configs: AutoMouseLayerConfig[];
}

/** What a device does when no layer override applies. */
export interface PointingDeviceConfig {
  /** RMK pointing-device id this entry configures. */
  device_id: number;
  mode: PointingMode;
}

/** While `layer` is the topmost active layer, `device_id` uses `mode`. */
export interface PointingLayerOverride {
  layer: number;
  device_id: number;
  mode: PointingMode;
}
