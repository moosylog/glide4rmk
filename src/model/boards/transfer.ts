import { profileById, resolveBoardProfile } from "./profiles";
import type { DeviceInfo } from "../wire";
import {
  GLOVE80_BOARD_KEYS,
  GLOVE80_COLS,
  GLOVE80_GRID,
  GLOVE80_ROWS,
  glove80Enrichment,
} from "./glove80";
import { GO60_COLS, GO60_KEYS, GO60_ROWS } from "./go60";

export type MoErgoBoard = "glove80" | "go60";

export interface MatrixPosition {
  row: number;
  col: number;
}

export interface BoardTransferModel {
  id: MoErgoBoard;
  name: string;
  rows: number;
  cols: number;
  physical: ReadonlyMap<string, string>;
  ledAt: ReadonlyMap<string, number>;
  positionForLed: ReadonlyMap<number, MatrixPosition>;
}

export const at = ({ row, col }: MatrixPosition): string => `${row},${col}`;
export const position = (row: number, col: number): MatrixPosition => ({ row, col });

function model(
  id: MoErgoBoard,
  name: string,
  rows: number,
  cols: number,
  keys: Array<{ position: MatrixPosition; label: string; led: number }>,
): BoardTransferModel {
  return {
    id,
    name,
    rows,
    cols,
    physical: new Map(keys.map((key) => [at(key.position), key.label])),
    ledAt: new Map(keys.map((key) => [at(key.position), key.led])),
    positionForLed: new Map(keys.map((key) => [key.led, key.position])),
  };
}

const gloveLabels = glove80Enrichment.labels ?? {};
const gloveKeys = GLOVE80_GRID.flatMap((logical, offset) => {
  if (logical === null) return [];
  const keyPosition = position(
    Math.floor(offset / GLOVE80_COLS),
    offset % GLOVE80_COLS,
  );
  return [{
    position: keyPosition,
    label: gloveLabels[at(keyPosition)] ?? `key ${logical}`,
    led: GLOVE80_BOARD_KEYS.get(logical)!.led,
  }];
});

export const GLOVE80_TRANSFER_MODEL = model(
  "glove80",
  "Glove80",
  GLOVE80_ROWS,
  GLOVE80_COLS,
  gloveKeys,
);

const go60Keys = GO60_KEYS.map((key) => ({
  position: position(key.row, key.col),
  label: key.label,
  led: key.led,
}));

export const GO60_TRANSFER_MODEL = model(
  "go60",
  "Go60",
  GO60_ROWS,
  GO60_COLS,
  go60Keys,
);

const BOARD_MODELS: Record<MoErgoBoard, BoardTransferModel> = {
  glove80: GLOVE80_TRANSFER_MODEL,
  go60: GO60_TRANSFER_MODEL,
};

/**
 * Go60's four full finger rows correspond to Glove80 rows 1–4. Its partial
 * bottom row keeps Glove80 r5c2–4/r5c9–11, and its three-key thumb arcs keep
 * Glove80's lower arcs. Glove80's function row, upper thumb arcs, and outer
 * two bottom keys on each half therefore have no Go60 destination.
 */
const GO60_TO_GLOVE80: ReadonlyMap<string, MatrixPosition> = new Map([
  ...Array.from({ length: 4 }, (_, row) =>
    [...Array.from({ length: 6 }, (_, col) => col), ...Array.from({ length: 6 }, (_, i) => i + 8)]
      .map((col): [string, MatrixPosition] => [at(position(row, col)), position(row + 1, col)]),
  ).flat(),
  ...[2, 3, 4, 9, 10, 11].map(
    (col): [string, MatrixPosition] => [at(position(4, col)), position(5, col)],
  ),
  ...Array.from({ length: 3 }, (_, row) =>
    [6, 7].map(
      (col): [string, MatrixPosition] => [at(position(row, col)), position(row + 3, col)],
    ),
  ).flat(),
]);

const GLOVE80_TO_GO60: ReadonlyMap<string, MatrixPosition> = new Map(
  [...GO60_TO_GLOVE80].map(([go60, glove80]) => [at(glove80), parsePosition(go60)]),
);

export function parsePosition(value: string): MatrixPosition {
  const [row, col] = value.split(",").map(Number);
  return { row, col };
}

/** The MoErgo board a profile id names, or null for any other board. */
export const moergoBoardOf = (id: string | undefined): MoErgoBoard | null =>
  id !== undefined && Object.hasOwn(BOARD_MODELS, id) ? (id as MoErgoBoard) : null;

export const boardModelOf = (id: MoErgoBoard): BoardTransferModel => BOARD_MODELS[id];

export function boardForMatrix(rows: number, cols: number): BoardTransferModel {
  const found = Object.values(BOARD_MODELS).find(
    (candidate) => candidate.rows === rows && candidate.cols === cols,
  );
  if (!found) {
    throw new Error(
      `Configuration transfer supports Glove80 (6x14) and Go60 (5x14); found ${rows}x${cols}`,
    );
  }
  return found;
}

export function boardForTarget(
  info: DeviceInfo,
  rows: number,
  cols: number,
): BoardTransferModel {
  const profile = resolveBoardProfile(info, { num_rows: rows, num_cols: cols });
  if (profile?.documents?.codec !== "moergo") {
    throw new Error(`No configuration transfer is registered for ${info.product_name} (${rows}x${cols}).`);
  }
  return boardForMatrix(rows, cols);
}

/** The board a matrix-cell count identifies, or `undefined` for a size neither
 *  MoErgo board uses. */
export function boardForMatrixCells(cells: number): BoardTransferModel | undefined {
  return Object.values(BOARD_MODELS).find(
    (candidate) => candidate.rows * candidate.cols === cells,
  );
}

export function transferMap(source: MoErgoBoard): ReadonlyMap<string, MatrixPosition> {
  return source === "go60" ? GO60_TO_GLOVE80 : GLOVE80_TO_GO60;
}

/** Whether two boards share a physical key-transfer mapping (the same board,
 *  or a known pair such as Glove80 ↔ Go60). */
export function canTransferBetween(from: string | null, to: string | null): boolean {
  if (from === to) return true;
  if (from === null || to === null) return false;
  return from in BOARD_MODELS && to in BOARD_MODELS;
}

/** The matrix position on `to` that corresponds to `pos` on `from`, or
 *  `undefined` when the boards have no mapping or the key has no counterpart. */
export function transferPosition(
  from: string | null,
  to: string | null,
  pos: MatrixPosition,
): MatrixPosition | undefined {
  if (from === to) return pos;
  if (!canTransferBetween(from, to)) return undefined;
  return transferMap(from as MoErgoBoard).get(at(pos));
}

/** Maps each 0-based thumb index (within a hand) on `from` to its counterpart
 *  thumb index on `to`, derived from the boards' physical transfer map and key
 *  groups. Returns `null` when the boards have no transfer map. */
export function thumbTransferMap(
  from: string | null,
  to: string | null,
): ReadonlyMap<number, number> | null {
  if (!canTransferBetween(from, to)) return null;
  const fromThumbs = from === null ? [] : (profileById(from)?.keyGroups?.thumbs.filter((spot) => spot.hand === "left") ?? []);
  const toThumbs = to === null ? [] : (profileById(to)?.keyGroups?.thumbs.filter((spot) => spot.hand === "left") ?? []);
  const map = new Map<number, number>();
  fromThumbs.forEach((spot, index) => {
    const dest = transferPosition(from, to, spot);
    if (!dest) return;
    const target = toThumbs.findIndex((each) => each.row === dest.row && each.col === dest.col);
    if (target >= 0) map.set(index, target);
  });
  return map;
}
