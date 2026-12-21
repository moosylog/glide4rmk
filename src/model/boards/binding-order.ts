// Where a MoErgo JSON layer keeps each key: a layer is a list of bindings in
// the board's logical key order, and the image holds each key at its matrix
// offset (`row * cols + col`). This is the map between them, by how many
// bindings a layer has (a board is told by its key count). Pure.

import { GLOVE80_GRID } from "./glove80";
import { GO60_COLS, GO60_KEYS } from "./go60";

const GLOVE80_OFFSETS: readonly number[] = (() => {
  const offsets: number[] = [];
  GLOVE80_GRID.forEach((logical, offset) => {
    if (logical !== null) offsets[logical] = offset;
  });
  return offsets;
})();

const GO60_OFFSETS: readonly number[] = GO60_KEYS.map(({ row, col }) => row * GO60_COLS + col);

/** Each JSON binding's matrix offset, for a layer of `bindings` keys; undefined for a board this does not know. */
export function bindingOffsets(bindings: number): readonly number[] | undefined {
  if (bindings === GLOVE80_OFFSETS.length) return GLOVE80_OFFSETS;
  if (bindings === GO60_OFFSETS.length) return GO60_OFFSETS;
  return undefined;
}
