// Reading what a keyboard stores, as one image (ADR 0012). Reading costs no
// flash, so every write is planned against a fresh read, never a kept copy.

import type { CapabilityId } from "../capabilities/types";
import type { DeviceCapabilities } from "../model/wire";
import { profileSlots } from "./kinds/morse-profile";
import type { RynkSession } from "../session/types";
import { isUnsupportedError } from "../session/unsupported";
import type { KeyboardImage } from "./image";
import { EVERY_ASKED, partOf, WHOLE_ITEMS, type AskedKind, type ReadCaps, type WholeKind, type WholePart } from "./kinds";

/** Which parts this keyboard has. The workbench's io features fit this shape. */
export interface ImageFeatures extends Partial<Record<AskedKind, boolean>> {
  scenesSupported: boolean;
  conditionalScenesSupported: boolean;
  pointingSupported: boolean;
  lightingOutputSupported: boolean;
  /** The firmware keeps layer names and which layer slots are used. */
  layerMetadata?: boolean;
  /** Read the macro region too (it is written as one item). */
  macros?: boolean;
  /** The optional parts to read too (ADR 0018); see `partsOf`. A part a record
   *  defines is asked for by its kind (`AskedKind`). */
  morseProfiles?: boolean;
  /** The effects whose parameters to read. */
  paramEffects?: number[];
}

/** The flag that says a keyboard has a capability, for the records read only
 *  where it does (`WholeBody.capability`). */
const CAPABILITY_FLAGS: Partial<Record<CapabilityId, keyof ImageFeatures>> = {
  pointing: "pointingSupported",
  "lighting.output": "lightingOutputSupported",
  "lighting.rules": "conditionalScenesSupported",
  "behaviors.macros": "macros",
};

/** Whether a record's part is read, given what the caller asks for. */
function readWanted({ kind, capability, read: { asked } }: (typeof WHOLE_ITEMS)[number], features: ImageFeatures): boolean {
  if (asked) return features[kind as AskedKind] === true;
  const flag = capability && CAPABILITY_FLAGS[capability];
  return flag ? features[flag] === true : true;
}

/** Which optional parts an image holds, so a read can hold the same. */
export function partsOf(image: KeyboardImage): Partial<ImageFeatures> {
  return {
    layerMetadata: image.metadata.length > 0,
    macros: image.macroOps !== undefined,
    ...Object.fromEntries(Object.keys(EVERY_ASKED).map((kind) => [kind, image[kind as AskedKind] !== undefined])),
    morseProfiles: image.morseProfiles !== undefined,
    paramEffects: Object.keys(image.effectParams ?? {}).map(Number),
    ...(image.pointing ? { pointingSupported: true } : {}),
  };
}

/** The optional parts, each read only when asked for (a realtime write's read-back reads only these). */
export async function readSettings(session: RynkSession, features: ImageFeatures): Promise<Partial<KeyboardImage>> {
  return (await settingsOf(session, features, strict)).parts;
}

async function settingsOf(session: RynkSession, features: ImageFeatures, read: PartReader): Promise<{ parts: Partial<KeyboardImage>; sizes: ReadSizes }> {
  const when = <T,>(part: ReadPart, wanted: boolean | undefined, run: () => Promise<T>) =>
    wanted ? read<T | undefined>(part, run, undefined) : Promise.resolve(undefined);
  const [recorded, profiles, params] = await Promise.all([
    readRecords(session, features, read, "asked", once(() => session.device.capabilities())),
    when("morseProfiles", features.morseProfiles, () => session.behavior.profiles()),
    Promise.all((features.paramEffects ?? []).map(async (effect) => [effect, (await session.lighting.extensionParams(effect)).map((param) => param.value)] as const)),
  ]);
  const parts: Partial<KeyboardImage> = { ...recorded.parts };
  const sizes: ReadSizes = { ...recorded.sizes };
  if (profiles) {
    sizes.morseProfiles = profiles.capacity;
    // No profile slots: nothing to compare or write.
    if (profiles.capacity > 0) parts.morseProfiles = profileSlots(profiles.capacity, profiles.entries);
  }
  if (params.length > 0) parts.effectParams = Object.fromEntries(params);
  return { parts, sizes };
}

/** The parts a record defines (sync/kinds): with the image, those read always
 *  or behind the flag that says the keyboard has them (`empty` when it has
 *  not); with the settings, those asked for by their kind (`read.asked`). A
 *  part whose read gave nothing is left out. */
async function readRecords(
  session: RynkSession,
  features: ImageFeatures,
  read: PartReader,
  which: "image" | "asked",
  caps: () => Promise<ReadCaps>,
): Promise<{ parts: Partial<KeyboardImage>; sizes: ReadSizes }> {
  const items = WHOLE_ITEMS.filter(({ read: { asked } }) => (which === "asked" ? asked === true : asked !== true));
  const unread = ({ read: record }: (typeof items)[number]) => ("unread" in record ? record.unread : record.empty);
  const results = await Promise.all(
    items.map((item): Promise<WholeRead> | WholeRead =>
      readWanted(item, features) ? read<WholeRead>(item.kind, () => item.read.run(session, caps), { value: item.read.empty }) : { value: unread(item) },
    ),
  );
  const parts: Partial<Record<WholePart, unknown>> = {};
  const sizes: ReadSizes = {};
  items.forEach((item, index) => {
    const { value, size } = results[index];
    if (value !== undefined) parts[partOf(item)] = value;
    if (size !== undefined) sizes[item.kind] = size;
  });
  return { parts: parts as Partial<KeyboardImage>, sizes };
}

/** A read image, with the layer state the layer rules need. */
export interface ReadImage extends KeyboardImage {
  activeLayers: number[];
  /** False only on old firmware without the full layer state. */
  layerStateComplete: boolean;
  /** How many slots the read tables have, where the read learned it. */
  sizes: ReadSizes;
}

/** Slot counts a read learns on the way; the capability set takes them from the connect read. */
export type ReadSizes = Partial<Record<"morseProfiles" | WholeKind, number>>;

/** The parts read one by one, each with the words a failed read is reported in
 *  and whether the firmware may lack it (a failure that says so is no fault). */
const NAMED_PARTS = {
  metadata: { label: "layer metadata", optional: true },
  encoders: { label: "encoders", optional: false },
  combos: { label: "combos", optional: true },
  morse: { label: "morse table", optional: false },
  forks: { label: "fork table", optional: false },
  scenes: { label: "lighting scenes", optional: false },
  morseProfiles: { label: "morse profiles", optional: true },
} as const satisfies Record<string, { label: string; optional: boolean }>;

export type ReadPart = keyof typeof NAMED_PARTS | WholeKind;

/** Each part's read: those named here and those a record defines (sync/kinds). */
export const READ_PARTS: Record<ReadPart, { label: string; optional: boolean }> = {
  ...NAMED_PARTS,
  ...(Object.fromEntries(WHOLE_ITEMS.map(({ kind, read }) => [kind, { label: read.label, optional: read.optional }])) as Record<WholeKind, { label: string; optional: boolean }>),
};

/** A part's read that failed, handed to `ReadOptions.onFailedRead`. */
export interface FailedRead {
  part: ReadPart;
  label: string;
  optional: boolean;
  error: unknown;
}

export interface ReadOptions {
  /** The capability record, when the caller has read it already. */
  caps?: DeviceCapabilities;
  /** Keep reading when a part fails: the part takes its empty value and this
   *  hears why (the connect read). Without it a failed part fails the read, as
   *  Send and its read-back need, but for a part the firmware may lack and says
   *  it does: that is empty in every read. The keys and the layer state always
   *  fail it. */
  onFailedRead?: (failure: FailedRead) => void;
}

type PartReader = <T>(part: ReadPart, run: () => Promise<T>, empty: T) => Promise<T>;

/** What a record's read gives (sync/kinds). */
type WholeRead = { value: unknown; size?: number };

/** A read made at most once, when first needed. */
function once<T>(run: () => Promise<T>): () => Promise<T> {
  let made: Promise<T> | undefined;
  return () => (made ??= run());
}

/** Whether a part's read failed because this firmware does not have the part, which is no fault. */
export function isAbsent({ optional, error }: Pick<FailedRead, "optional" | "error">): boolean {
  return optional && isUnsupportedError(error);
}

const strict: PartReader = async (part, run, empty) => {
  try {
    return await run();
  } catch (error) {
    if (isAbsent({ ...READ_PARTS[part], error })) return empty;
    throw error;
  }
};

function tolerant(onFailedRead: (failure: FailedRead) => void): PartReader {
  return async (part, run, empty) => {
    try {
      return await run();
    } catch (error) {
      onFailedRead({ part, ...READ_PARTS[part], error });
      return empty;
    }
  };
}

const none = <T,>(): Promise<T[]> => Promise.resolve([]);

export async function readImage(session: RynkSession, features: ImageFeatures, options: ReadOptions = {}): Promise<ReadImage> {
  const caps = options.caps ?? (await session.device.capabilities());
  const read = options.onFailedRead ? tolerant(options.onFailedRead) : strict;
  const each = <T,>(count: number, run: (index: number) => Promise<T>) =>
    Promise.all(Array.from({ length: count }, (_, index) => run(index)));
  const [metadata, layerKeymaps, layerState, combos, morse, forks, recorded] =
    await Promise.all([
      features.layerMetadata ? read("metadata", () => each(caps.num_layers, (layer) => session.keymap.getLayerMetadata(layer)), []) : none<never>(),
      session.keymap.readAll(),
      session.keymap.layerState(),
      caps.max_combos > 0 ? read("combos", () => session.combos.readAll(), []) : none<never>(),
      caps.max_morses > 0 ? read("morse", () => session.morse.readAll(), []) : none<never>(),
      caps.max_forks > 0 ? read("forks", () => session.forks.readAll(), []) : none<never>(),
      readRecords(session, features, read, "image", async () => caps),
    ]);
  const encoders = await read("encoders", () => each(caps.num_layers, (layer) =>
    each(caps.num_encoders, (encoder) => session.keymap.getEncoder(encoder, layer)),
  ), Array.from({ length: caps.num_layers }, () => []));
  const [scenes, settings] = await Promise.all([
    features.scenesSupported ? read("scenes", () => session.lighting.scenes.readScenes(), []) : none<never>(),
    settingsOf(session, features, read),
  ]);
  const keys = caps.num_rows * caps.num_cols;
  const layers = Array.from({ length: caps.num_layers }, (_, layer) => {
    const found = layerKeymaps.find((candidate) => candidate.layer === layer);
    if (!found) throw new Error(`keymap read omitted layer ${layer}`);
    if (found.actions.length !== keys) throw new Error(`keymap layer ${layer} returned ${found.actions.length} keys; expected ${keys}`);
    return found.actions;
  });
  return {
    metadata,
    layers,
    encoders,
    defaultLayer: layerState.defaultLayer,
    activeLayers: layerState.activeLayers,
    layerStateComplete: layerState.complete,
    combos,
    morse,
    forks,
    ...(recorded.parts as Pick<KeyboardImage, WholePart>),
    scenes,
    ...settings.parts,
    sizes: { ...settings.sizes, ...recorded.sizes },
  };
}
