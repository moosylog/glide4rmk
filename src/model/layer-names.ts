// How a layer is named to the person: by the name it was given, else by its
// number. Pure, so core code (layer moves, history) can name layers too; the
// screens use it through ui/shared/layer-names.ts and ui/shared/useKeyText.ts.

/** A layer on its own: its name, else "Layer n". An empty or blank stored name is no name. */
export function layerName(metadata: readonly { name: string }[] | null | undefined, layer: number): string {
  return metadata?.[layer]?.name?.trim() || `Layer ${layer}`;
}

/** The layer slots in use, as the layer list shows them; every slot on a keyboard that stores no metadata. */
export function occupiedLayers(metadata: readonly { occupied: boolean }[] | null | undefined, slots: number): number[] {
  return metadata ? metadata.flatMap((entry, layer) => (entry.occupied ? [layer] : [])) : Array.from({ length: slots }, (_, layer) => layer);
}
