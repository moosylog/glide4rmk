// Where each layer goes when layers are moved or deleted: destination slot by
// source slot. What a part of the layout does with it (a key, a combo, a
// setting that names a layer) is its own; this says only how a layer number
// and a layer mask move. Pure.

/** Source slot -> destination slot; a layer it lacks is deleted. */
export type LayerMapping = ReadonlyMap<number, number>;

/** The slot a layer goes to; a layer the mapping lacks is refused, naming `path`. */
export function mapLayer(layer: number, mapping: LayerMapping, path: string): number {
  const mapped = mapping.get(layer);
  if (mapped === undefined) {
    throw new Error(`${path} refers to deleted layer ${layer}`);
  }
  return mapped;
}

/** A layer mask after the move; a layer the mapping lacks drops out of it. */
export function remapMask(mask: number, mapping: LayerMapping): number {
  let remapped = 0;
  for (let layer = 0; layer < 32; layer += 1) {
    if ((mask & (1 << layer)) === 0) continue;
    const destination = mapping.get(layer);
    if (destination !== undefined) remapped |= 1 << destination;
  }
  return remapped >>> 0;
}
