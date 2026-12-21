import type { KeyboardModel } from "../model/keyboard";
import type { KeyAction } from "../model/wire";
import {
  at,
  position,
  boardForMatrixCells,
  boardForMatrix,
  transferMap,
} from "../model/boards/transfer";
import type { BoardTransferModel, MatrixPosition, MoErgoBoard } from "../model/boards/transfer";
import { ruleFromWire, ruleToWire } from "../session/lighting-rules";
import type { ImportNote, RuntimeSnapshot } from "./document";

// Moving a whole configuration file's snapshot from one MoErgo board to its
// peer. The key mapping itself is pure and lives in model/boards/transfer.ts;
// this part reads the file's snapshot and its lighting rules, so it sits with
// the files (src/config).

export function boardForSnapshot(snapshot: RuntimeSnapshot): BoardTransferModel {
  const size = snapshot.layers[0]?.length;
  if (size === undefined) throw new Error("Configuration has no keymap layers");
  if (snapshot.layers.some((layer) => layer.length !== size)) {
    throw new Error("Configuration keymap layers do not all use the same matrix size");
  }
  const found = boardForMatrixCells(size);
  if (!found) {
    throw new Error(
      `Configuration transfer supports Glove80 (84 matrix cells) and Go60 (70 matrix cells); found ${size}`,
    );
  }
  return found;
}

function meaningful(action: KeyAction): boolean {
  return action !== "No" && action !== "Transparent";
}

function actionSummary(action: KeyAction): string {
  return typeof action === "string" ? action : JSON.stringify(action);
}

function keyNote(
  source: BoardTransferModel,
  target: BoardTransferModel,
  layer: number,
  keyPosition: MatrixPosition,
  action: KeyAction,
): ImportNote {
  const label = source.physical.get(at(keyPosition));
  return {
    approximated: false,
    location: `layer ${layer}, ${source.name} ${label ? `${label} ` : ""}[${keyPosition.row}, ${keyPosition.col}]`,
    message: `${actionSummary(action)} has no corresponding key on ${target.name}.`,
  };
}

function targetLedMap(model: KeyboardModel): ReadonlyMap<string, number> {
  return new Map(
    model.keys.flatMap((key) =>
      key.ledId === undefined ? [] : [[`${key.row},${key.col}`, key.ledId] as const],
    ),
  );
}

export interface SnapshotTransfer {
  snapshot: RuntimeSnapshot;
  notes: ImportNote[];
  source: MoErgoBoard;
  target: MoErgoBoard;
  converted: boolean;
}

/**
 * Translate the source board's physical positions onto the peer board. Target
 * positions with no source counterpart stay as they are; source bindings with
 * no destination are retained in the report instead of disappearing silently.
 */
export function transferSnapshot(
  sourceSnapshot: RuntimeSnapshot,
  targetRows: number,
  targetCols: number,
  targetSnapshot: RuntimeSnapshot,
  targetKeyboard?: KeyboardModel,
  /** The person's own mapping; the built-in one when left out. */
  customMapping?: ReadonlyMap<string, MatrixPosition>,
): SnapshotTransfer {
  const source = boardForSnapshot(sourceSnapshot);
  const target = boardForMatrix(targetRows, targetCols);
  if (source.id === target.id) {
    return {
      snapshot: sourceSnapshot,
      notes: [],
      source: source.id,
      target: target.id,
      converted: false,
    };
  }

  const mapping = customMapping ?? transferMap(source.id);
  const notes: ImportNote[] = [];
  const layers = sourceSnapshot.layers.map((sourceLayer, layer) => {
    const targetLayer = targetSnapshot.layers[layer];
    if (!targetLayer) {
      throw new Error(
        `Layout has ${sourceSnapshot.layers.length} layers; ${target.name} supports ${targetSnapshot.layers.length}`,
      );
    }
    const result = structuredClone(targetLayer);
    for (let offset = 0; offset < sourceLayer.length; offset += 1) {
      const sourcePosition = position(Math.floor(offset / source.cols), offset % source.cols);
      const destination = mapping.get(at(sourcePosition));
      const action = sourceLayer[offset];
      if (destination) {
        result[destination.row * target.cols + destination.col] = action;
      } else if (meaningful(action)) {
        notes.push(keyNote(source, target, layer, sourcePosition, action));
      }
    }
    return result;
  });

  const behaviors = structuredClone(sourceSnapshot.behaviors);
  if (behaviors?.hold_trigger_positions) {
    behaviors.hold_trigger_positions = behaviors.hold_trigger_positions.flatMap((entry) => {
      const destination = mapping.get(at(entry));
      if (destination) return [{ ...entry, ...destination }];
      notes.push({
        approximated: false,
        location: `morse hold trigger [${entry.row}, ${entry.col}]`,
        message: `The ${source.name} position has no corresponding key on ${target.name}.`,
      });
      return [];
    });
  }

  if (behaviors?.combos) {
    behaviors.combos = behaviors.combos.map((combo, index) => {
      if (!("Positions" in combo)) return combo;
      const positions = combo.Positions.positions.map((entry) => mapping.get(at(entry)));
      if (positions.some((entry) => entry === undefined)) {
        notes.push({
          approximated: false,
          location: `combo ${index}`,
          message: `Disabled because a required position has no corresponding key on ${target.name}.`,
        });
        return { Actions: { actions: [], output: "No", layers: combo.Positions.layers } };
      }
      return { Positions: { ...combo.Positions, positions: positions.filter((entry) => entry !== undefined) } };
    });
  }

  const profilesWithPositions = new Set(sourceSnapshot.behaviors?.hold_trigger_positions?.map((entry) => entry.profile));
  for (const profile of profilesWithPositions) {
    if (!behaviors?.hold_trigger_positions?.some((entry) => entry.profile === profile)) {
      throw new Error(`Morse profile ${profile} would lose all hold-trigger positions. Edit its position policy before migrating.`);
    }
  }

  const lighting = structuredClone(sourceSnapshot.lighting);
  if (lighting) {
    const targetLeds = targetKeyboard ? targetLedMap(targetKeyboard) : target.ledAt;
    const mappedTargetLeds = new Set(
      [...mapping.values()].flatMap((destination) => {
        const led = targetLeds.get(at(destination));
        return led === undefined ? [] : [led];
      }),
    );
    const mapLed = (led: number): number | undefined => {
      const sourcePosition = source.positionForLed.get(led);
      const destination = sourcePosition && mapping.get(at(sourcePosition));
      return destination ? targetLeds.get(at(destination)) : undefined;
    };

    const convertedScenes = lighting.scenes.flatMap((cell, index) => {
      const led = mapLed(cell.led_id);
      if (led !== undefined) return [{ ...cell, led_id: led }];
      notes.push({
        approximated: false,
        location: `lighting scene ${index}, LED ${cell.led_id}`,
        message: `The ${source.name} light has no corresponding key on ${target.name}.`,
      });
      return [];
    });
    const preservedScenes = (targetSnapshot.lighting?.scenes ?? []).filter(
      (cell) => !mappedTargetLeds.has(cell.led_id),
    );
    lighting.scenes = [...preservedScenes, ...convertedScenes];

    if (lighting.conditional_scenes) {
      const convertedRules = lighting.conditional_scenes.flatMap((rule, index) => {
        const semantic = ruleFromWire(rule);
        const led = mapLed(semantic.cell.led_id);
        if (led !== undefined) {
          return [ruleToWire({ ...semantic, cell: { ...semantic.cell, led_id: led } })];
        }
        notes.push({
          approximated: false,
          location: `conditional lighting rule ${index}, LED ${semantic.cell.led_id}`,
          message: `The ${source.name} light has no corresponding key on ${target.name}.`,
        });
        return [];
      });
      const preservedRules = (targetSnapshot.lighting?.conditional_scenes ?? []).filter(
        (rule) => !mappedTargetLeds.has(rule.led_id),
      );
      lighting.conditional_scenes = [...preservedRules, ...convertedRules];
    }
  }

  return {
    snapshot: { ...sourceSnapshot, rows: target.rows, cols: target.cols, layers, behaviors, lighting },
    notes,
    source: source.id,
    target: target.id,
    converted: true,
  };
}
