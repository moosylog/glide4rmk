// A simulated board from nothing but its profile (model/boards, ADR 0089): the
// keys where the profile has them, the LEDs it wires and the zones they form,
// the capacities its RMK build keeps, the trackpads it carries. No keys are
// bound and no behaviors or lights are stored: that is a board fresh from the
// factory. A demo board, or an offline board, is this with something laid over.

import type { DeviceCapabilities, Key, PointingConfig } from "../../vendor/rynk-wasm/rynk_wasm";
import type { BoardProfile } from "../../model/boards/profile";
import { emptyMorseProfile } from "../../model/slots";
import { addPointingDevice } from "../../model/pointing";
import { PALETTEFX_PACK } from "./effect-pack";
import { startingProfiles } from "./ble";
import type { BoardSpec } from "./spec";
import { buildTopology, type SimLed } from "./topology";

const matrixOrder = (a: string, b: string): number => {
  const [ar, ac] = a.split(",").map(Number);
  const [br, bc] = b.split(",").map(Number);
  return ar - br || ac - bc;
};

/** The simulated board a profile describes. Throws when the profile lacks what a board needs. */
export function profileBoard(profile: BoardProfile): BoardSpec {
  const { build, leds, keyCenters, matrix } = profile;
  if (!build || !leds || !keyCenters) throw new Error(`the ${profile.name} profile cannot make a simulated board`);
  const keys = Object.keys(keyCenters).sort(matrixOrder);
  const place = (key: string): { row: number; col: number } => {
    const [row, col] = key.split(",").map(Number);
    return { row, col };
  };

  const layoutKeys: Key[] = keys.map((key) => {
    const { x, y, r } = keyCenters[key];
    return { ...place(key), rect: { x, y, w: 1, h: 1 }, r, rect2: undefined, pivot: undefined };
  });

  const thumbs = new Set(leds.thumbKeys);
  const simLeds: SimLed[] = keys
    .map((key): SimLed => {
      const led = leds.byKey[key];
      if (led === undefined) throw new Error(`the ${profile.name} profile has no LED under ${key}`);
      const { x, y } = keyCenters[key];
      const node = led < leds.perHalf ? 0 : 1;
      const zoneIds = leds.zones
        .filter(({ covers }) =>
          covers === "all" || (covers === "thumbs" ? thumbs.has(key) : covers === (node === 0 ? "left" : "right")))
        .map(({ id }) => id);
      return { id: led, ...place(key), x, y, node, physicalIndex: led - node * leds.perHalf, zoneIds };
    })
    .sort((a, b) => a.id - b.id);

  const capabilities: DeviceCapabilities = {
    num_layers: build.layers,
    num_rows: matrix.rows,
    num_cols: matrix.cols,
    num_encoders: 0,
    max_combos: build.combos,
    max_combo_keys: build.comboKeys,
    macro_space_size: build.macroBytes,
    max_morses: build.morses,
    max_patterns_per_key: build.patternsPerMorse,
    max_forks: build.forks,
    storage_enabled: true,
    lighting_enabled: true,
    is_split: true,
    num_split_peripherals: 1,
    ble_enabled: true,
    num_ble_profiles: build.bleProfiles,
    max_payload_size: 256,
    max_bulk_keys: 28,
    max_bulk_items: 4,
    max_macros: build.macros,
    macros_writable: true,
    bulk_transfer_supported: true,
    max_connections: 1,
    dongle_profile: undefined,
  };

  const noPointing: PointingConfig = { revision: 1, device_count: 0, devices: [], override_count: 0, overrides: [] };
  const pointing = (profile.enrichment.pointingDevices ?? []).reduce(
    (config: PointingConfig, device) => addPointingDevice(config, device.id),
    noPointing,
  );
  const wakeLayers = profile.magicLayer ? 1 << profile.magicLayer.layer : 0;
  const slots = matrix.rows * matrix.cols;

  return {
    title: profile.name,
    description: `${profile.name} layout workspace.`,
    info: {
      rmk_version: { major: 0, minor: 7, patch: 0 },
      vendor_id: profile.identity.vendorId,
      product_id: profile.identity.productId,
      manufacturer: "MoErgo",
      product_name: profile.identity.productName,
      serial_number: `SIM-${profile.id.toUpperCase()}`,
    },
    capabilities,
    protocol: { major: 1, minor: 0 },
    build: { label: `${profile.name} simulated build` },
    connection: { usb: "Suspended", ...startingProfiles(build.bleProfiles, { state: "Connected", bonded: true }), preferred: "Ble" },
    layout: { default_variant: 0, variants: [{ name: profile.name, keys: layoutKeys, encoders: [] }] },
    topology: buildTopology(1, leds.zones.map(({ id, name }) => ({ id, name })), simLeds),
    // Every slot the build keeps; a new board binds nothing yet.
    defaultLayers: Array.from({ length: build.layers }, (_, layer) =>
      Array.from({ length: slots }, () => (layer === 0 ? ("No" as const) : ("Transparent" as const)))),
    layerNames: ["Base"],
    defaultEncoders: Array.from({ length: build.layers }, () => []),
    pointingConfig: pointing,
    battery: { Available: { charge_state: "Discharging", level: 84 } },
    peripheralBattery: { Available: { charge_state: "Discharging", level: 79 } },
    brightness: 180,
    background: { enabled: false, hue: 0, saturation: 0, value: 32, speed: 128, mode: "Solid" },
    behavior: {
      combo_timeout_ms: 50,
      oneshot_timeout_ms: 1000,
      tap_interval_ms: 200,
      tap_capslock_interval_ms: 350,
      morse_default_profile: emptyMorseProfile(),
      morse_prior_idle_time_ms: 0,
    },
    ledIndicator: { num_lock: false, caps_lock: false, scroll_lock: false, compose: false, kana: false },
    morseProfileCount: build.morseProfiles,
    holdTriggerPositionCapacity: build.holdTriggerKeys,
    seedHoldTriggerPositions: [],
    sceneCapacity: build.sceneCells,
    overlayCapacity: build.tryOutLights,
    sceneEffectCapacity: build.sceneEffects,
    otherHalf: "current",
    seedCombos: [],
    seedMorse: [],
    seedForks: [],
    seedScenes: [],
    compiledScenes: [],
    compiledScenePolicy: "EffectiveOnly",
    conditionalScenes: [],
    lightingControls: { output_toggle_user_action: undefined, wake_layers: wakeLayers },
    runtimeConditionalCapacity: build.lightRules,
    runtimeConditionalPredicates: true,
    seedRuntimeConditionalScenes: [],
    extensionEffects: PALETTEFX_PACK,
    lightingOutputMode: {
      mode: "PoweredOnly",
      powered: false,
      wake_active: true,
      effective_enabled: true,
      powered_only_scope: "Local",
      cycle_user_action: 13,
      wake_layers: wakeLayers,
      indicator: undefined,
    },
  };
}
