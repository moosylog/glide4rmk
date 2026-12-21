// The demo Glove80: the Glove80 profile's simulated board (from-profile.ts) with
// a keymap, advanced slots and lights laid over it so the editors open onto
// real data. Four layer slots, not the build's sixteen: tests that need room
// paste into vacant slots, so keep fixtures free of keys that turn on a
// vacant one. Legends come from the profile's labels, so the default keymap
// and rendered labels agree.

import type {
  ComboDefinition,
  HidKeyCode,
  Fork,
  KeyAction,
  LightingConditionalSceneCell,
  LightingAdvancedConditionalSceneCell,
  LightingSceneCell,
  Morse,
} from "../../vendor/rynk-wasm/rynk_wasm";
import { GLOVE80_COLS, GLOVE80_ROWS } from "../../model/boards/glove80";
import { emptyFork, emptyMorse, noModifiers, noStateBits } from "../../model/slots";
import { profileById } from "../../model/boards/profiles";
import { hid, layerOn, type BoardSpec } from "./board";
import { profileBoard } from "./from-profile";

const profile = profileById("glove80")!;
const base = profileBoard(profile);

const labels = profile.enrichment.labels ?? {};
const ledOf = (row: number, col: number): number => profile.leds!.byKey[`${row},${col}`];
const keyPlaces = Object.keys(profile.leds!.byKey).map((key) => {
  const [row, col] = key.split(",").map(Number);
  return { row, col };
});

const LEGEND_ACTIONS: Record<string, KeyAction> = {
  "=": hid("Equal"),
  "−": hid("Minus"),
  "\\": hid("Backslash"),
  ";": hid("Semicolon"),
  "'": hid("Quote"),
  ",": hid("Comma"),
  ".": hid("Dot"),
  "/": hid("Slash"),
  "`": hid("Grave"),
  "[": hid("LeftBracket"),
  "]": hid("RightBracket"),
  Tab: hid("Tab"),
  Esc: hid("Escape"),
  Del: hid("Delete"),
  Home: hid("Home"),
  End: hid("End"),
  Enter: hid("Enter"),
  Space: hid("Space"),
  "⌫": hid("Backspace"),
  "←": hid("Left"),
  "→": hid("Right"),
  "↑": hid("Up"),
  "↓": hid("Down"),
  Magic: layerOn(2),
  L3: layerOn(2),
  L4: layerOn(3),
};

export function actionForLegend(label: string, rightHalf: boolean): KeyAction {
  switch (label) {
    case "Shift":
      return hid(rightHalf ? "RShift" : "LShift");
    case "Ctrl":
      return hid(rightHalf ? "RCtrl" : "LCtrl");
    case "Alt":
      return hid(rightHalf ? "RAlt" : "LAlt");
    case "⌘":
      return hid(rightHalf ? "RGui" : "LGui");
  }
  const fixed = LEGEND_ACTIONS[label];
  if (fixed) return fixed;
  if (/^(F[1-9]|F10|[A-Z])$/.test(label)) return hid(label as HidKeyCode);
  if (/^[0-9]$/.test(label)) return hid(`Kc${label}` as HidKeyCode);
  return "No";
}

const NUM_LAYERS = 4;
const GRID_SIZE = GLOVE80_ROWS * GLOVE80_COLS;

function buildLayers(): KeyAction[][] {
  const layerAt = (fill: (label: string, rightHalf: boolean) => KeyAction): KeyAction[] =>
    Array.from({ length: GRID_SIZE }, (_, index) => {
      const col = index % GLOVE80_COLS;
      const label = labels[`${Math.floor(index / GLOVE80_COLS)},${col}`];
      return label === undefined ? "No" : fill(label, col >= 7);
    });
  const base = layerAt(actionForLegend);
  const transparent = layerAt(() => "Transparent");
  const layers = [base, ...Array.from({ length: NUM_LAYERS - 1 }, () => [...transparent])];
  layers[2][3 * GLOVE80_COLS + 2] = { Single: { User: 13 } };
  layers[2][3 * GLOVE80_COLS + 3] = { Single: { User: 13 } };
  return layers;
}

// A few pre-programmed advanced slots so the editors open onto real data;
// the rest of each table reads back as empty, like fresh firmware.

// J+K chorded together produce Escape (the classic vim combo).
const seedCombos: ComboDefinition[] = [
  { Actions: { actions: [hid("J"), hid("K")], output: hid("Escape"), layers: 0xffffffff } },
];

// Morse slot 0: tap (pattern 0b1·0) types Escape, hold (0b1·1) enables layer 1.
const seedMorse: Morse[] = [
  {
    ...emptyMorse(),
    profile: { ...emptyMorse().profile, mode: "Normal", hold_timeout_ms: 200 },
    actions: [
      [0b10, { Key: { Hid: "Escape" } }],
      [0b11, { LayerOn: 1 }],
    ],
  },
];

// Fork slot 0: Dot becomes Semicolon while either Shift is held.
const shiftBits = {
  ...noStateBits(),
  modifiers: { ...noModifiers(), left_shift: true, right_shift: true },
};
const seedForks: Fork[] = [
  {
    ...emptyFork(),
    trigger: hid("Dot"),
    negative_output: hid("Dot"),
    positive_output: hid("Semicolon"),
    match_any: shiftBits,
  },
];

// A small on-device scene: layer 1 tints the number row amber, the durable
// per-layer lighting the real firmware keeps in flash.
const seedScenes: LightingSceneCell[] = keyPlaces
  .filter(({ row, col }) => /^[0-9]$/.test(labels[`${row},${col}`] ?? ""))
  .map(({ row, col }) => ({
    layer: 1,
    led_id: ledOf(row, col),
    effect: { Solid: { color: { r: 255, g: 170, b: 30 } } },
  }));

// Immutable defaults reported by the mock firmware through the same protocol
// source as hardware. These mirror this mock board build; the UI never infers
// them from the Glove80 model.
const compiledScenes: LightingSceneCell[] = [
  ...[3, 43, 4, 44, 5, 45].map(
    (led_id): LightingSceneCell => ({
      layer: 0,
      led_id,
      effect: { Solid: { color: { r: 24, g: 24, b: 24 } } },
    }),
  ),
  ...([0, 40, 1, 41, 2, 42, 6, 46, 7, 47, 8, 48, 9, 49] as const).flatMap(
    (led_id): LightingSceneCell[] =>
      [
        { layer: 0, color: { r: 0, g: 0, b: 255 } },
        { layer: 1, color: { r: 0, g: 255, b: 0 } },
        { layer: 2, color: { r: 255, g: 0, b: 255 } },
        { layer: 3, color: { r: 255, g: 0, b: 0 } },
      ].map(({ layer, color }) => ({ layer, led_id, effect: { Solid: { color } } })),
  ),
];

const solid = (r: number, g: number, b: number) =>
  ({ Solid: { color: { r, g, b } } }) as const;

function ledForLabel(wanted: string): number {
  const entry = keyPlaces.find(({ row, col }) => labels[`${row},${col}`] === wanted);
  if (!entry) throw new Error(`mock Glove80 has no ${wanted} key`);
  return ledOf(entry.row, entry.col);
}

// Representative keyboard.toml-compiled rules: F1-F5 show active layers,
// layer 3 marks its gaming keys, and the Magic layer exposes both batteries.
const conditionalScenes: LightingConditionalSceneCell[] = [];
for (let layer = 0; layer < NUM_LAYERS; layer++) {
  const led_id = ledForLabel(`F${layer + 1}`);
  conditionalScenes.push(
    {
      conditions: {
        layer: { layer, active: false },
        battery: undefined,
        output_mode: undefined,
      },
      led_id,
      effect: solid(180, 20, 20),
    },
    {
      conditions: {
        layer: { layer, active: true },
        battery: undefined,
        output_mode: undefined,
      },
      led_id,
      effect: solid(20, 180, 70),
    },
  );
}
for (const label of ["W", "A", "S", "D"]) {
  conditionalScenes.push({
    conditions: {
      layer: { layer: 3, active: true },
      battery: undefined,
      output_mode: undefined,
    },
    led_id: ledForLabel(label),
    effect: solid(220, 35, 35),
  });
}
conditionalScenes.push({
  conditions: {
    layer: { layer: 3, active: true },
    battery: undefined,
    output_mode: undefined,
  },
  led_id: ledForLabel("⌫"),
  effect: solid(255, 155, 25),
});
for (const [node, leds] of [
  [0, [39, 38, 37, 36, 35]],
  [1, [79, 78, 77, 76, 75]],
] as const) {
  leds.forEach((led_id, index) => {
    conditionalScenes.push({
      conditions: {
        layer: { layer: 2, active: true },
        battery: { node, min_level: 1 + index * 20, max_level: undefined, charge: "Any" },
        output_mode: undefined,
      },
      led_id,
      effect: solid(30, 190, 70),
    });
  });
}
conditionalScenes.push({
  conditions: {
    layer: { layer: 2, active: true },
    battery: undefined,
    output_mode: undefined,
  },
  led_id: ledForLabel("S"),
  effect: solid(160, 160, 160),
});

// The mutable ordered table, as a host would have written it: a battery
// warning that outranks the compiled gauge on the same LED, and a layer-3
// override that recolors one of the compiled gaming keys. Order is meaning —
// the blink lands after the solid warning and wins the slot they share.
const seedRuntimeConditionalScenes: LightingAdvancedConditionalSceneCell[] = [
  {
    cell: {
      conditions: {
        layer: undefined,
        battery: { node: 0, min_level: undefined, max_level: 20, charge: "Discharging" },
        output_mode: undefined,
      },
      led_id: ledForLabel("Esc"),
      effect: solid(200, 40, 0),
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: {
        layer: undefined,
        battery: { node: 0, min_level: undefined, max_level: 10, charge: "Discharging" },
        output_mode: undefined,
      },
      led_id: ledForLabel("Esc"),
      effect: { Blink: { color: { r: 255, g: 0, b: 0 }, period_ms: 600, phase_ms: 0, duty: 50 } },
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: {
        layer: undefined,
        battery: { node: 1, min_level: undefined, max_level: 20, charge: "Discharging" },
        output_mode: undefined,
      },
      led_id: ledForLabel("Del"),
      effect: solid(200, 40, 0),
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: {
        layer: { layer: 0, active: true },
        battery: {
          node: 0,
          min_level: undefined,
          max_level: undefined,
          charge: "Charging",
        },
        output_mode: undefined,
      },
      led_id: ledForLabel("Esc"),
      effect: { Breathe: { color: { r: 0, g: 200, b: 90 }, period_ms: 2400, phase_ms: 0, step_ms: 16 } },
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: {
        layer: { layer: 3, active: true },
        battery: undefined,
        output_mode: undefined,
      },
      led_id: ledForLabel("W"),
      effect: { Blink: { color: { r: 40, g: 120, b: 255 }, period_ms: 800, phase_ms: 0, duty: 63 } },
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
  ...([
    ["AlwaysOn", solid(0, 128, 0)],
    ["AlwaysOff", solid(128, 0, 0)],
    ["PoweredOnly", solid(0, 64, 160)],
  ] as const).map(([output_mode, effect]) => ({
    cell: {
      conditions: {
        layer: { layer: 2, active: true },
        battery: undefined,
        output_mode,
      },
      led_id: ledForLabel("A"),
      effect,
    },
    connection: undefined,
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  })),
  // The extended predicates, so the mock exercises the same editors a current
  // keyboard does: an effects-state indicator and a USB-presence indicator.
  {
    cell: {
      conditions: { layer: { layer: 2, active: true }, battery: undefined, output_mode: undefined },
      led_id: ledForLabel("Z"),
      effect: solid(0, 128, 0),
    },
    connection: undefined,
    effects: { enabled: true },
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: { layer: { layer: 2, active: true }, battery: undefined, output_mode: undefined },
      led_id: ledForLabel("Z"),
      effect: solid(128, 0, 0),
    },
    connection: undefined,
    effects: { enabled: false },
    layers: undefined,
    indicators: undefined,
  },
  {
    cell: {
      conditions: { layer: { layer: 2, active: true }, battery: undefined, output_mode: undefined },
      led_id: ledForLabel("X"),
      effect: solid(0, 160, 64),
    },
    connection: {
      transport: undefined,
      profile: undefined,
      ble_state: undefined,
      bonded: undefined,
      usb_connected: true,
    },
    effects: undefined,
    layers: undefined,
    indicators: undefined,
  },
];

const capabilities = { ...base.capabilities, num_layers: NUM_LAYERS };

export const glove80Board: BoardSpec = {
  ...base,
  title: "Demo: Glove80",
  description: "Simulated split ergo board — 80 keys, dual halves, per-key RGB.",
  info: { ...base.info, serial_number: "MOCK-GLOVE80-001" },
  capabilities,
  build: { label: "config 0e70aaf9 / glove80-rmk v0.1.0 (mockbuil) / RMK rmk-v0.8.2-992-gmockbuil" },
  defaultLayers: buildLayers(),
  layerNames: ["Base", "Lower", "Magic", "Games"],
  initialDefaultLayer: 1,
  defaultEncoders: Array.from({ length: NUM_LAYERS }, () => []),
  seedCombos,
  seedMorse,
  seedForks,
  seedHoldTriggerPositions: [{ profile: 255, row: 3, col: 8 }, { profile: 255, row: 3, col: 9 }],
  seedScenes,
  compiledScenes,
  conditionalScenes,
  seedRuntimeConditionalScenes,
};
