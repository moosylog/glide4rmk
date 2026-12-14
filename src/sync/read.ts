// Reading what a keyboard stores, as one image (ADR 0012). Reading costs no
// flash, so every write is planned against a fresh read, never a kept copy.

import type { DeviceCapabilities, LightingMutableState, LightingState, MorseProfileEntry } from "../model/wire";
import type { RynkSession } from "../session/types";
import { normalizePointingConfig } from "../model/pointing";
import type { KeyboardImage } from "./image";
import { EVERY_ASKED, WHOLE_ITEMS, type AskedKind, type WholeKind } from "./kinds";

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
  layerPolicy?: boolean;
  lightingState?: boolean;
  extension?: boolean;
  extensionOverlay?: boolean;
  /** The effects whose parameters to read. */
  paramEffects?: number[];
  /** The effect program. */
  program?: boolean;
}

/** Which optional parts an image holds, so a read can hold the same. */
export function partsOf(image: KeyboardImage): Partial<ImageFeatures> {
  return {
    layerMetadata: image.metadata.length > 0,
    macros: image.macroOps !== undefined,
    ...Object.fromEntries(Object.keys(EVERY_ASKED).map((kind) => [kind, image[kind as AskedKind] !== undefined])),
    morseProfiles: image.morseProfiles !== undefined,
    layerPolicy: image.layerPolicy !== undefined,
    lightingState: image.lightingState !== undefined,
    extension: image.extension !== undefined,
    extensionOverlay: image.extensionOverlay !== undefined,
    paramEffects: Object.keys(image.effectParams ?? {}).map(Number),
    program: image.program !== undefined,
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
  const [recorded, profiles, sceneStatus, lighting, extension, layers, params, program] = await Promise.all([
    readRecords(session, features, read, "asked"),
    when("morseProfiles", features.morseProfiles, () => session.behavior.profiles()),
    when("layerPolicy", features.layerPolicy, () => session.lighting.scenes.sceneStatus()),
    when("lightingState", features.lightingState, () => session.lighting.state()),
    when("extension", features.extension, () => session.lighting.extension()),
    when("extensionOverlay", features.extensionOverlay, () => session.lighting.extensionLayers()),
    Promise.all((features.paramEffects ?? []).map(async (effect) => [effect, (await session.lighting.extensionParams(effect)).map((param) => param.value)] as const)),
    when("program", features.program, () => session.lighting.readProgram()),
  ]);
  const parts: Partial<KeyboardImage> = { ...recorded.parts };
  const sizes: ReadSizes = { ...recorded.sizes };
  if (profiles) {
    sizes.morseProfiles = profiles.capacity;
    // No profile slots: nothing to compare or write.
    if (profiles.capacity > 0) parts.morseProfiles = profileSlots(profiles.capacity, profiles.entries);
  }
  if (sceneStatus) parts.layerPolicy = sceneStatus.policy;
  if (lighting) parts.lightingState = mutableLighting(lighting);
  if (extension) parts.extension = extension.state;
  if (layers) parts.extensionOverlay = layers.overlay ?? null;
  if (params.length > 0) parts.effectParams = Object.fromEntries(params);
  if (program) parts.program = program;
  return { parts, sizes };
}

/** The parts a record defines (sync/kinds): those always read, or those read
 *  only when asked for (`read.asked`) and asked for. A part whose read gave
 *  nothing is left out. */
async function readRecords(session: RynkSession, features: ImageFeatures, read: PartReader, which: "always" | "asked"): Promise<{ parts: Partial<KeyboardImage>; sizes: ReadSizes }> {
  const asked = (kind: string): kind is AskedKind => kind in EVERY_ASKED;
  const items = WHOLE_ITEMS.filter(({ kind }) => (which === "asked" ? asked(kind) && features[kind] : !asked(kind)));
  const results = await Promise.all(items.map((item) => read<WholeRead>(item.kind, () => item.read.run(session), { value: item.read.empty })));
  const parts: Partial<Record<WholeKind, unknown>> = {};
  const sizes: ReadSizes = {};
  items.forEach(({ kind }, index) => {
    const { value, size } = results[index];
    if (value !== undefined) parts[kind] = value;
    if (size !== undefined) sizes[kind] = size;
  });
  return { parts: parts as Partial<KeyboardImage>, sizes };
}

/** Profiles by slot, null where a slot is empty. */
export function profileSlots(capacity: number, entries: readonly MorseProfileEntry[]): (MorseProfileEntry | null)[] {
  const slots: (MorseProfileEntry | null)[] = Array.from({ length: capacity }, () => null);
  for (const entry of entries) slots[entry.index] = entry;
  return slots;
}

/** The part of the lighting state a write sets. */
export function mutableLighting(state: LightingState): LightingMutableState {
  return { output_enabled: state.output_enabled, output_brightness: state.output_brightness, background: { ...state.background } };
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
  combos: { label: "combos", optional: false },
  morse: { label: "morse table", optional: false },
  forks: { label: "fork table", optional: false },
  macroOps: { label: "macros", optional: false },
  pointing: { label: "pointing configuration", optional: true },
  scenes: { label: "lighting scenes", optional: false },
  runtimeConditionalScenes: { label: "conditional lighting scenes", optional: false },
  wakeLayers: { label: "lighting output mode", optional: true },
  morseProfiles: { label: "morse profiles", optional: true },
  layerPolicy: { label: "lighting scene status", optional: true },
  lightingState: { label: "lighting state", optional: false },
  extension: { label: "lighting extension", optional: true },
  extensionOverlay: { label: "lighting extension layers", optional: true },
  program: { label: "effect program", optional: false },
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
   *  Send and its read-back need. The keys and the layer state always do. */
  onFailedRead?: (failure: FailedRead) => void;
}

type PartReader = <T>(part: ReadPart, run: () => Promise<T>, empty: T) => Promise<T>;

/** What a record's read gives (sync/kinds). */
type WholeRead = { value: unknown; size?: number };

const strict: PartReader = (_part, run) => run();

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
  const [metadata, layerKeymaps, layerState, combos, morse, forks, recorded, pointing, macroOps] =
    await Promise.all([
      features.layerMetadata ? read("metadata", () => each(caps.num_layers, (layer) => session.keymap.getLayerMetadata(layer)), []) : none<never>(),
      session.keymap.readAll(),
      session.keymap.layerState(),
      caps.max_combos > 0 ? read("combos", () => session.combos.readAll(), []) : none<never>(),
      caps.max_morses > 0 ? read("morse", () => session.morse.readAll(), []) : none<never>(),
      caps.max_forks > 0 ? read("forks", () => session.forks.readAll(), []) : none<never>(),
      readRecords(session, features, read, "always"),
      // Read as the draft keeps it (`normalizePointingConfig`), so an unchanged configuration compares equal.
      features.pointingSupported ? read("pointing", async () => normalizePointingConfig(await session.pointing.get()), null) : Promise.resolve(null),
      // A keyboard without macro space holds an empty region.
      features.macros ? (caps.macro_space_size > 0 ? read("macroOps", () => session.macros.read(), []) : none<never>()) : Promise.resolve(undefined),
    ]);
  const encoders = await read("encoders", () => each(caps.num_layers, (layer) =>
    each(caps.num_encoders, (encoder) => session.keymap.getEncoder(encoder, layer)),
  ), Array.from({ length: caps.num_layers }, () => []));
  const [scenes, runtimeConditionalScenes, outputMode, settings] = await Promise.all([
    features.scenesSupported ? read("scenes", () => session.lighting.scenes.readScenes(), []) : none<never>(),
    features.conditionalScenesSupported ? read("runtimeConditionalScenes", () => session.lighting.conditionalScenes.read(), []) : none<never>(),
    features.lightingOutputSupported ? read("wakeLayers", () => session.lighting.outputMode(), null) : Promise.resolve(null),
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
    ...(macroOps ? { macroOps } : {}),
    ...(recorded.parts as Pick<KeyboardImage, WholeKind>),
    scenes,
    runtimeConditionalScenes,
    wakeLayers: outputMode?.wake_layers ?? 0,
    pointing,
    ...settings.parts,
    sizes: { ...settings.sizes, ...recorded.sizes },
  };
}
