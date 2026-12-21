/** Persistent logical metadata for one fixed firmware layer slot. */
export interface LayerMetadata {
  occupied: boolean;
  name: string;
}

/** How many layers are in use: the slots up to the last occupied one (all of them when the keyboard keeps no names). */
export const layersInUse = (layers: readonly unknown[], metadata: readonly { occupied: boolean }[] | null | undefined): number =>
  metadata && metadata.length > 0 ? metadata.reduce((count, slot, index) => (slot.occupied ? index + 1 : count), 0) : layers.length;
