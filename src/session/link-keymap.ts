// The keymap, the slot tables and the macro region over a link: whole layers
// read in bulk pages or key by key, rows written as the firmware pages them,
// the combo, morse and fork tables, and macros written smallest-growth first.

import type {
  ComboDefinition,
  KeyAction as WireKey,
  DeviceCapabilities,
  LayerState,
  MacroOp,
  Morse,
  RynkClient,
} from "../vendor/rynk-wasm/rynk_wasm";
import type { Fork, KeyAction } from "../model/wire";
import type { LayerKeymap, LayerSnapshot } from "./types";
import { asKept, forkAsKept, isLayerModTap, readingKeys, toWire, type AsksFirmware } from "./link-keys";
import { retryBusy } from "./flash-writes";

/** What these readers need of the session: its client and its capabilities, read once. */
export interface KeymapLink {
  client: RynkClient;
  capabilities(): Promise<DeviceCapabilities>;
  /** Whether the keyboard runs standard RMK. */
  standard: AsksFirmware;
}

/** Decode the protocol's least-significant-bit-first active-layer bitmap. */
export function decodeLayerState(state: LayerState): LayerSnapshot {
  const activeLayers: number[] = [];
  for (let byte = 0; byte < state.active_bitmap.length; byte++) {
    for (let bit = 0; bit < 8; bit++) {
      if ((state.active_bitmap[byte] & (1 << bit)) !== 0) {
        activeLayers.push(byte * 8 + bit);
      }
    }
  }
  return {
    defaultLayer: state.default_layer,
    activeLayers,
    complete: true,
  };
}

export async function readAllLayers(link: KeymapLink): Promise<LayerKeymap[]> {
  const caps = await link.capabilities();
  const perLayer = caps.num_rows * caps.num_cols;
  const layers: LayerKeymap[] = [];
  for (let layer = 0; layer < caps.num_layers; layer++) {
    const actions: KeyAction[] = [];
    while (actions.length < perLayer) actions.push(...(await readKeys(link, caps, layer, actions.length, perLayer)));
    layers.push({ layer, actions });
  }
  return layers;
}

/** The layer's keys from `start` on, at least one: a page, or one key on firmware without bulk transfer. */
async function readKeys({ client, standard }: KeymapLink, { bulk_transfer_supported, num_cols }: DeviceCapabilities, layer: number, start: number, perLayer: number): Promise<KeyAction[]> {
  const at = (key: number) => [layer, Math.floor(key / num_cols), key % num_cols] as const;
  if (!bulk_transfer_supported) return asKept(standard, [await readingKeys(standard, () => client.get_key(...at(start)))]);
  const page = await readingKeys(standard, () => client.get_keymap_bulk(...at(start)));
  if (page.actions.length === 0) throw new Error(`keymap bulk read stalled at layer ${layer}, key ${start}`);
  const actions = page.actions.slice(0, perLayer - start);
  if (!actions.some(isLayerModTap) || !(await standard())) return actions;
  // Another key's length is not this one's: every key after it in the page may
  // have moved up or down a place, so each is read by itself.
  const single: WireKey[] = [];
  for (let key = start; key < start + actions.length; key++) single.push(await readingKeys(standard, () => client.get_key(...at(key))));
  return asKept(standard, single);
}

export async function replaceAllLayers(link: KeymapLink, layers: LayerKeymap[]): Promise<void> {
  const caps = await link.capabilities();
  const perLayer = caps.num_rows * caps.num_cols;
  if (layers.length !== caps.num_layers) {
    throw new Error(`keymap write has ${layers.length} layers; expected ${caps.num_layers}`);
  }
  for (let layer = 0; layer < caps.num_layers; layer += 1) {
    const actions = layers[layer]?.actions;
    if (layers[layer]?.layer !== layer || actions.length !== perLayer) {
      throw new Error(`keymap write omitted or malformed layer ${layer}`);
    }
    await writeRows(link, layer, 0, actions);
  }
}

/** The client pages a range by whole rows sized for the firmware's flash
 *  queue and resends a page answered `Busy`; firmware without bulk transfer
 *  takes the same cells one at a time. */
export async function writeRows(link: KeymapLink, layer: number, startRow: number, actions: KeyAction[]): Promise<void> {
  const caps = await link.capabilities();
  const start = startRow * caps.num_cols;
  if (caps.bulk_transfer_supported) {
    await link.client.write_keymap_from(layer * caps.num_rows * caps.num_cols + start, actions.map(toWire));
    return;
  }
  for (const [index, action] of actions.entries()) {
    const key = start + index;
    await retryBusy(() =>
      link.client.set_key(layer, Math.floor(key / caps.num_cols), key % caps.num_cols, toWire(action)),
    );
  }
}

export async function readLayerState(link: KeymapLink): Promise<LayerSnapshot> {
  try {
    return decodeLayerState(await link.client.get_layer_state());
  } catch {
    // Older firmware exposes only the highest active layer and the default.
    const current = await link.client.get_current_layer();
    const defaultLayer = await link.client.get_default_layer();
    return {
      defaultLayer,
      activeLayers: [...new Set([defaultLayer, current])],
      complete: false,
    };
  }
}

export async function readCombos(link: KeymapLink): Promise<ComboDefinition[]> {
  const caps = await link.capabilities();
  return readSlotTable(
    caps,
    caps.max_combos,
    async (start) => (await link.client.get_combo_definition_bulk(start)).definitions,
    (index) => link.client.get_combo_definition(index),
  );
}

export async function readMorse(link: KeymapLink): Promise<Morse[]> {
  const caps = await link.capabilities();
  return readSlotTable(
    caps,
    caps.max_morses,
    async (start) => (await link.client.get_morse_bulk(start)).configs,
    (index) => link.client.get_morse(index),
  );
}

export async function readForks(link: KeymapLink): Promise<Fork[]> {
  // No bulk endpoint for forks; always per-index.
  const caps = await link.capabilities();
  const forks: Fork[] = [];
  for (let index = 0; index < caps.max_forks; index++) {
    forks.push(await forkAsKept(link.standard, () => link.client.get_fork(index)));
  }
  return forks;
}

async function readSlotTable<T>(
  caps: DeviceCapabilities,
  total: number,
  bulk: (startIndex: number) => Promise<T[]>,
  single: (index: number) => Promise<T>,
): Promise<T[]> {
  const items: T[] = [];
  if (caps.bulk_transfer_supported) {
    while (items.length < total) {
      const page = await bulk(items.length);
      if (page.length === 0) {
        throw new Error(`bulk slot read stalled at slot ${items.length} of ${total}`);
      }
      items.push(...page.slice(0, total - items.length));
    }
  } else {
    for (let index = 0; index < total; index++) {
      items.push(await single(index));
    }
  }
  return items;
}

export async function readMacroRegion(link: KeymapLink): Promise<MacroOp[][]> {
  const caps = await link.capabilities();
  const macros: MacroOp[][] = [];
  for (let index = 0; index < caps.max_macros; index++) {
    macros.push(await link.client.read_macro(index));
  }
  while (macros.at(-1)?.length === 0) macros.pop();
  return macros;
}

export async function writeMacroRegion(link: KeymapLink, macros: MacroOp[][]): Promise<void> {
  const caps = await link.capabilities();
  if (!caps.macros_writable) throw new Error("device macros are read-only");
  if (macros.length > caps.max_macros) throw new Error("macro slot capacity exceeded");
  const size = macros.reduce((total, ops) => total + link.client.macro_size(ops), caps.max_macros - macros.length);
  if (size > caps.macro_space_size) throw new Error("macro storage capacity exceeded");
  const before = await readMacroRegion(link);
  // Free shrinking slots first so a replacement can reuse their storage.
  const indices = Array.from({ length: Math.max(before.length, macros.length) }, (_, index) => index);
  const growth = (index: number) =>
    link.client.macro_size(macros[index] ?? []) - link.client.macro_size(before[index] ?? []);
  indices.sort((a, b) => growth(a) - growth(b));
  for (const index of indices) {
    if (JSON.stringify(before[index] ?? []) !== JSON.stringify(macros[index] ?? [])) {
      await link.client.write_macro(index, macros[index] ?? []);
    }
  }
}
