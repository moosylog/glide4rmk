// Key decorations (ADR 0094): the colours, label, picture and note GLIDE gives a key,
// kept in the layout beside the keys (a layout note, ADR 0028) and never sent to
// the keyboard. A key is named by its layer and matrix offset (`row * cols + col`),
// the way the image names it. Pure.

export interface KeyDecoration {
  /** The cap's colour, as CSS (GLIDE writes `#rrggbb` or `#rrggbbaa`). */
  background?: string;
  /** The colour of the text and picture on the cap; absent, the one that reads on it. */
  color?: string;
  /** Text drawn on the cap in place of what the key does. */
  label?: string;
  /** A picture's name, as GLIDE writes it (`fa-angle-double-up`); kept whether or not this app has it. */
  icon?: string;
  /** A note about the key; not drawn on it. */
  description?: string;
}

/** The decorated keys, by `"<layer>.<offset>"`. */
export type Decorations = Readonly<Record<string, KeyDecoration>>;

export const noDecorations: Decorations = {};

/** GLIDE's colour presets for a key's Background and Color. */
export const KEY_COLOR_PRESETS: readonly string[] = ["#e5484d", "#f76b15", "#f5d90a", "#46a758", "#12a594", "#0091ff", "#8e4ec6", "#e93d82", "#000000"];

const FIELDS = ["background", "color", "label", "icon", "description"] as const;

const place = (layer: number, offset: number) => `${layer}.${offset}`;

/** The decoration with its empty fields left out; undefined when nothing is left. */
export function cleanDecoration(raw: unknown): KeyDecoration | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const kept: KeyDecoration = {};
  for (const field of FIELDS) {
    const value = (raw as Record<string, unknown>)[field];
    if (typeof value === "string" && value.trim() !== "") kept[field] = value;
  }
  return Object.keys(kept).length > 0 ? kept : undefined;
}

export function decorationAt(decorations: Decorations, layer: number, offset: number): KeyDecoration | undefined {
  return decorations[place(layer, offset)];
}

/** The decorations with this key's replaced; none (or an empty one) takes its decoration off. */
export function withDecoration(decorations: Decorations, layer: number, offset: number, decoration: KeyDecoration | undefined): Decorations {
  const { [place(layer, offset)]: _old, ...rest } = decorations;
  const kept = cleanDecoration(decoration);
  return kept ? { ...rest, [place(layer, offset)]: kept } : rest;
}

/** What to change of a decoration: a field given replaces it, null or an empty text takes it off. */
export type DecorationPatch = Partial<Record<keyof KeyDecoration, string | null>>;

/** The decorations with `patch` on every key in `offsets` of a layer; these same ones when nothing changes. */
export function decorateKeys(decorations: Decorations, layer: number, offsets: readonly number[], patch: DecorationPatch): Decorations {
  let next = decorations;
  for (const offset of offsets) {
    const old = decorationAt(next, layer, offset);
    const merged = cleanDecoration({ ...old, ...patch });
    if (FIELDS.some((field) => merged?.[field] !== old?.[field])) next = withDecoration(next, layer, offset, merged);
  }
  return next;
}

/** The decorations after a layer rewrite: `order` is each destination slot's source slot (a layer
 *  operation's `layerOrder`), so a layer takes its keys' decorations where it goes and a deleted one's go. */
export function followLayers(decorations: Decorations, order: readonly number[]): Decorations {
  const moved: Record<string, KeyDecoration> = {};
  for (const [at, decoration] of Object.entries(decorations)) {
    const [layer, offset] = at.split(".").map(Number);
    order.forEach((source, destination) => {
      if (source === layer) moved[place(destination, offset)] = decoration;
    });
  }
  return moved;
}

/** The decorations of layers a draft deleted, by the layer's name on the
 *  keyboard and then the key's offset, so that dropping the delete brings them
 *  back, also after the history is gone (ADR 0118). */
export type ShelvedDecorations = Readonly<Record<string, Readonly<Record<string, KeyDecoration>>>>;

export const noShelved: ShelvedDecorations = {};

/** A layer by its slot and its name on the keyboard. */
export interface NamedSlot {
  slot: number;
  name: string;
}

/** The shelf after `deleted` layers go: each takes its keys' decorations (read
 *  at the slot it leaves) in place of what its name held, and a name the
 *  keyboard no longer has (`onKeyboard`) is dropped. */
export function shelve(
  shelf: ShelvedDecorations,
  decorations: Decorations,
  deleted: readonly NamedSlot[],
  onKeyboard: ReadonlySet<string>,
): ShelvedDecorations {
  const next = Object.fromEntries(Object.entries(shelf).filter(([name]) => onKeyboard.has(name)));
  for (const { slot, name } of deleted) {
    const keys = Object.entries(decorations).flatMap(([at, decoration]) => {
      const [layer, offset] = at.split(".");
      return Number(layer) === slot ? [[offset, decoration] as const] : [];
    });
    if (keys.length > 0) next[name] = Object.fromEntries(keys);
    else delete next[name];
  }
  return next;
}

/** The decorations and the shelf after the `returned` layers are back in their slots. */
export function unshelve(
  shelf: ShelvedDecorations,
  decorations: Decorations,
  returned: readonly NamedSlot[],
): { decorations: Decorations; shelvedDecorations: ShelvedDecorations } {
  const back: Record<string, KeyDecoration> = { ...decorations };
  const left = { ...shelf };
  for (const { slot, name } of returned) {
    for (const [offset, decoration] of Object.entries(left[name] ?? {})) back[place(slot, Number(offset))] = decoration;
    delete left[name];
  }
  return { decorations: back, shelvedDecorations: left };
}

/** The shelf as text for the browser's storage; empty when there is none. */
export function writeShelved(shelf: ShelvedDecorations): string {
  return Object.keys(shelf).length === 0 ? "" : JSON.stringify(shelf);
}

/** The shelf in text from `writeShelved`; none when it is empty or not theirs. */
export function readShelved(text: string | null | undefined): ShelvedDecorations {
  if (!text) return noShelved;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return noShelved;
    const kept: Record<string, Record<string, KeyDecoration>> = {};
    for (const [name, keys] of Object.entries(parsed)) {
      if (typeof keys !== "object" || keys === null) continue;
      for (const [offset, raw] of Object.entries(keys)) {
        const decoration = cleanDecoration(raw);
        if (/^\d+$/.test(offset) && decoration) (kept[name] ??= {})[offset] = decoration;
      }
    }
    return kept;
  } catch {
    return noShelved;
  }
}

/** The decorations as text for the browser's storage; empty when there are none. */
export function writeDecorations(decorations: Decorations): string {
  return Object.keys(decorations).length === 0 ? "" : JSON.stringify(decorations);
}

/** The decorations in text from `writeDecorations`; none when it is empty or not theirs. */
export function readDecorations(text: string | null | undefined): Decorations {
  if (!text) return noDecorations;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return noDecorations;
    const kept: Record<string, KeyDecoration> = {};
    for (const [at, raw] of Object.entries(parsed)) {
      const decoration = cleanDecoration(raw);
      if (/^\d+\.\d+$/.test(at) && decoration) kept[at] = decoration;
    }
    return kept;
  } catch {
    return noDecorations;
  }
}

/** Which ink reads on a colour: `dark` ink on a light colour, `light` on a dark one (its alpha aside). Anything but `#rgb`, `#rrggbb` or `#rrggbbaa` gets dark ink. */
export function inkOn(background: string): "dark" | "light" {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:(?<=#[0-9a-f]{6})[0-9a-f]{2})?$/i.exec(background.trim())?.[1];
  if (!hex) return "dark";
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
  const [red, green, blue] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.18 ? "dark" : "light";
}
