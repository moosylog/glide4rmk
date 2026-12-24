// Simulated "Standard RMK 42": a wireless split of 3x6 keys and three thumb
// keys a half, on standard RMK instead of the fork the MoErgo boards run
// (standard-rmk.ts). It counts eight combos it will not tell this app about, and
// keeps no layer names, tap-hold profiles or behavior options: the board that
// proves such a keyboard, with a sticky key on its second layer, opens, changes and saves nothing it did not read.

import type { DeviceCapabilities, EncoderAction, HidKeyCode, Key, KeyAction } from "../../model/wire";
import { emptyMorseProfile } from "../../model/slots";
import { hid, layerOn, type BoardSpec } from "./spec";
import { buildTopology } from "./topology";
import { startingProfiles } from "./ble";
import { onStandardRmk } from "./standard-rmk";

const ROWS = 4;
const COLS = 12;
const NUM_LAYERS = 4;
/** The thumb keys' columns in the last row; its other cells have no key. */
const THUMBS = [3, 4, 5, 6, 7, 8];

/** How far the right half sits from the left. */
const GAP = 1.5;
const place = (row: number, col: number): Key => ({
  row,
  col,
  rect: { x: col * 1.02 + (col >= COLS / 2 ? GAP : 0), y: row * 1.02 + (row === ROWS - 1 ? 0.2 : 0), w: 0.94, h: 0.94 },
  r: 0,
  rect2: undefined,
  pivot: undefined,
});

const layoutKeys: Key[] = [
  ...Array.from({ length: (ROWS - 1) * COLS }, (_, index) => place(Math.floor(index / COLS), index % COLS)),
  ...THUMBS.map((col) => place(ROWS - 1, col)),
];

const keys = (...codes: HidKeyCode[]): KeyAction[] => codes.map(hid);
const transparentRow = (): KeyAction[] => Array.from({ length: COLS }, (): KeyAction => "Transparent");
/** The last row: the six thumb keys, and nothing where there is no key. */
const thumbRow = (thumbs: KeyAction[]): KeyAction[] =>
  Array.from({ length: COLS }, (_, col): KeyAction => thumbs[THUMBS.indexOf(col)] ?? "No");
const transparentThumbs = () => thumbRow(THUMBS.map((): KeyAction => "Transparent"));

/** Standard RMK's `Sticky(Modifier(LShift), profile 4)`, as the link gives a key GLIDE4RMK does not know (link-keys.ts). */
const stickyKey: KeyAction = { Unknown: [2, "LAlt", "A"] };

const defaultLayers: KeyAction[][] = [
  [
    ...keys("Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Backspace"),
    ...keys("LCtrl", "A", "S", "D", "F", "G", "H", "J", "K", "L", "Semicolon", "Quote"),
    ...keys("LShift", "Z", "X", "C", "V", "B", "N", "M", "Comma", "Dot", "Slash", "Escape"),
    ...thumbRow([hid("LGui"), layerOn(1), hid("Space"), hid("Enter"), layerOn(2), hid("RAlt")]),
  ],
  [
    ...keys("Tab", "Kc1", "Kc2", "Kc3", "Kc4", "Kc5", "Kc6", "Kc7", "Kc8", "Kc9", "Kc0", "Delete"),
    stickyKey,
    ...transparentRow().slice(1, COLS / 2),
    ...keys("Left", "Down", "Up", "Right", "Home", "End"),
    ...transparentRow(),
    ...transparentThumbs(),
  ],
  [
    ...keys("F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"),
    ...keys("MediaPlayPause", "MediaPrevTrack", "MediaNextTrack", "AudioMute", "AudioVolDown", "AudioVolUp"),
    ...transparentRow().slice(COLS / 2),
    ...transparentRow(),
    ...transparentThumbs(),
  ],
  [...transparentRow(), ...transparentRow(), ...transparentRow(), ...transparentThumbs()],
];

const capabilities: DeviceCapabilities = {
  num_layers: NUM_LAYERS,
  num_rows: ROWS,
  num_cols: COLS,
  num_encoders: 0,
  max_combos: 8,
  max_combo_keys: 4,
  macro_space_size: 256,
  max_morses: 8,
  max_patterns_per_key: 8,
  max_forks: 8,
  storage_enabled: true,
  lighting_enabled: false,
  is_split: true,
  num_split_peripherals: 1,
  ble_enabled: true,
  num_ble_profiles: 3,
  max_payload_size: 64,
  max_bulk_keys: 16,
  max_bulk_items: 4,
  max_macros: 16,
  macros_writable: true,
  bulk_transfer_supported: true,
  max_connections: 1,
  dongle_profile: undefined,
};

export const standard42Board: BoardSpec = onStandardRmk({
  title: "Demo: Standard RMK 42",
  description: "Simulated wireless split on standard RMK: no combos here, no layer names, no RGB.",
  info: {
    rmk_version: { major: 0, minor: 8, patch: 2 },
    vendor_id: 0x4c4b,
    product_id: 0x0042,
    manufacturer: "RMK",
    product_name: "Standard RMK 42",
    serial_number: "rynk:STANDARD-42-0001",
  },
  capabilities,
  protocol: { major: 0, minor: 3 },
  // Never told: standard RMK has no GetBuildInfo.
  build: { label: "" },
  connection: {
    usb: "Disabled",
    ...startingProfiles(capabilities.num_ble_profiles, { state: "Connected", bonded: true }),
    preferred: "Ble",
  },
  layout: { default_variant: 0, variants: [{ name: "Standard RMK 42", keys: layoutKeys, encoders: [] }] },
  topology: buildTopology(0, [], []),
  defaultLayers,
  defaultEncoders: Array.from({ length: NUM_LAYERS }, (): EncoderAction[] => []),
  battery: { Available: { charge_state: "Discharging", level: 80 } },
  peripheralBattery: { Available: { charge_state: "Discharging", level: 76 } },
  brightness: 0,
  background: { enabled: false, hue: 0, saturation: 0, value: 0, speed: 0, mode: "Solid" },
  behavior: {
    combo_timeout_ms: 50,
    oneshot_timeout_ms: 1000,
    tap_interval_ms: 200,
    tap_capslock_interval_ms: 350,
    morse_default_profile: emptyMorseProfile(),
    morse_prior_idle_time_ms: 120,
  },
  ledIndicator: { num_lock: false, caps_lock: false, scroll_lock: false, compose: false, kana: false },
  // Stored on the keyboard, for the tests that nothing here touches it.
  seedCombos: [{ Actions: { actions: keys("J", "K"), output: hid("Escape"), layers: 0xffffffff } }],
});
