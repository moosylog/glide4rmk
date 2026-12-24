// The catalog (ADR 0019): every operation by name, and what it takes, as plain
// data: its input as JSON Schema (ADR 0078), checked through its nesting before
// it runs. The workbench's catalog (workbench/calls.ts) lists these beside the
// io's own calls, for Flows and later WebMCP; nothing is registered.

import { fixLayout } from "./fixes";
import { setKeys, swapKeys } from "./keys";
import { setKeyDecorations } from "./decorations";
import { pasteKeys, pasteKeyStyle } from "./paste-keys";
import { setKeyTiming } from "./key-timing";
import { addLayer, deleteLayer, moveLayer, renameLayer } from "./layers";
import { pasteLayers } from "./paste-layers";
import { pasteCombos } from "./paste-combos";
import { setTimingProfile } from "./timing-profiles";
import { setHoldTriggers } from "./hold-triggers";
import { clearSceneCells, clearLayerLights, copyLayerLights, setBatteryBar, setConnectionKey, setKeyEffects, setKeyLight, setLayerLights, setRules, setStatusLights } from "./lighting";
import { removeEffectProgram, runEffectProgram } from "./effect-program";
import { setMagicLayer } from "./magic-layer";
import { applyTransform } from "./transform";
import { renameCombo, setCombos } from "./combos";
import {
  createBehavior,
  deleteBehavior,
  deleteUnusedBehaviors,
  pasteBehaviors,
  renameBehavior,
  setBehavior,
} from "./behaviors";
import { present, problemWith, type JsonSchema } from "../model/schema";
import type { OperationFacts, OperationResult } from "./types";
import type { KeyboardImage } from "../sync/image";

// The names are GLIDE's where GLIDE has the operation (set_keys, add_behavior,
// update_behavior, add_layer, rename_layer), so a Flow or a WebMCP tool reads
// the same in both apps (ADR 0031).
const NAMED = {
  set_keys: setKeys,
  swap_keys: swapKeys,
  set_key_timing: setKeyTiming,
  set_key_decorations: setKeyDecorations,
  set_combos: setCombos,
  rename_combo: renameCombo,
  add_layer: addLayer,
  rename_layer: renameLayer,
  move_layer: moveLayer,
  delete_layer: deleteLayer,
  set_key_light: setKeyLight,
  set_key_effects: setKeyEffects,
  set_status_lights: setStatusLights,
  set_layer_lights: setLayerLights,
  clear_layer_lights: clearLayerLights,
  clear_scene_cells: clearSceneCells,
  copy_layer_lights: copyLayerLights,
  set_rules: setRules,
  set_connection_key: setConnectionKey,
  set_battery_bar: setBatteryBar,
  set_magic_layer: setMagicLayer,
  run_effect_program: runEffectProgram,
  remove_effect_program: removeEffectProgram,
  apply_transform: applyTransform,
  add_behavior: createBehavior,
  update_behavior: setBehavior,
  set_timing_profile: setTimingProfile,
  set_hold_triggers: setHoldTriggers,
  rename_behavior: renameBehavior,
  delete_behavior: deleteBehavior,
  delete_unused_behaviors: deleteUnusedBehaviors,
  paste_behaviors: pasteBehaviors,
  paste_keys: pasteKeys,
  paste_key_style: pasteKeyStyle,
  paste_layers: pasteLayers,
  paste_combos: pasteCombos,
  fix_layout: fixLayout,
} as const;

/** GLIDE4RMK's first names, still run until ADR 0031 retires them; never listed. */
export const FORMER_NAMES = { create_behavior: "add_behavior", set_behavior: "update_behavior" } as const;

/** Every operation a caller may name: GLIDE's names, and the former ones as aliases. */
export const OPERATIONS = { ...NAMED, create_behavior: NAMED.add_behavior, set_behavior: NAMED.update_behavior } as const;

export type OperationName = keyof typeof OPERATIONS;
export type InputOf<Name extends OperationName> = Parameters<(typeof OPERATIONS)[Name]["run"]>[1];

/** One operation as the catalog lists it. */
export interface OperationInfo {
  name: OperationName;
  description: string;
  /** What it takes, as JSON Schema with the shapes it names in `$defs`. */
  input: JsonSchema;
}

/** The operations, by their names (former names are not listed). */
export function operationCatalog(): OperationInfo[] {
  return (Object.keys(NAMED) as (keyof typeof NAMED)[]).map((name) => {
    const { description, input } = NAMED[name];
    return { name, description, input: present(input) };
  });
}

/** Runs an operation by name on an image; the input is checked against its schema first, through its nesting. */
export function runOperation<Name extends OperationName>(
  name: Name,
  image: KeyboardImage,
  input: InputOf<Name>,
  facts: OperationFacts,
): OperationResult {
  const operation = OPERATIONS[name] as { input: JsonSchema; run(image: KeyboardImage, input: unknown, facts: OperationFacts): OperationResult } | undefined;
  if (!operation) return { ok: false, message: `There is no operation called ${String(name)}` };
  const problem = problemWith(operation.input, input);
  if (problem) return { ok: false, message: `${name}: ${problem.field} ${problem.problem}`, input: problem };
  return operation.run(image, input, facts);
}
