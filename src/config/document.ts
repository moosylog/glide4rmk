// Configuration documents: the seam between a file on disk and live device
// state.
//
// Both supported formats — native MoErgo TOML and the MoErgo Layout Editor's
// JSON backup — are parsed, validated and rendered by the same Rust
// code the `moergo-control` CLI runs, compiled to wasm. Nothing here reimplements
// the formats; this module only assembles the arguments that code needs and
// restates its results in the workbench's own vocabulary.

import wasmInit, {
  detect_config_format,
  parse_config_document,
  render_config_as,
} from "../vendor/moergo-config-wasm/moergo_config_wasm";
import type {
  ConfigFormat,
  EffectParamSet,
  ExtensionCatalog,
  ImportNote,
  KeyTopologyInput,
  ParsedConfig as FileConfig,
  RuntimeSnapshot as FileSnapshot,
} from "../vendor/moergo-config-wasm/moergo_config_wasm";
import { boardForMatrixCells } from "../model/boards/transfer";
import type { LightingTopology, RynkSession } from "../session/types";
import { normalizePointingConfig } from "../model/pointing";
import { partOf, WHOLE_ITEMS } from "../sync/kinds";
import { ITEM_RECORDS } from "../sync/kinds/records";
import type { FileReports, FileSection } from "../sync/kinds/indexed";
import type { KeyboardImage } from "../sync/image";
import type { KeyAction } from "../model/wire";
import type { LayoutNotes } from "./layout-notes";
import type { Reports } from "../model/reports";
import { withBlinkDuties } from "../model/lighting/effect";
import { withFileBlinkDuties } from "./blink-duty";
import { withOffTimings } from "./off-timings";
import { withKnownKeyNames } from "./zmk-key-aliases";
import { initWasm as initRynkWasm } from "../session/wasm";

export type { ConfigFormat, ExtensionCatalog, ImportNote };

/** A layout as a file describes it; made from a keyboard, it may hold keys a file cannot (`withoutUnknownKeys`). */
export type RuntimeSnapshot = Omit<FileSnapshot, "layers"> & { layers: KeyAction[][] };
export type ParsedConfig = Omit<FileConfig, "snapshot"> & { snapshot: RuntimeSnapshot };

let wasmReady: Promise<unknown> | null = null;

/** One-shot loader for both wasm modules (this document module and the
 *  session's rynk-wasm): pure model code calls into both synchronously, so
 *  nothing may run before this resolves. `openBundle` awaits it before any
 *  workbench opens. A failed init is retryable on the next attempt. */
export function initConfigWasm(): Promise<unknown> {
  wasmReady ??= Promise.all([wasmInit(), initRynkWasm()]).catch((error: unknown) => {
    wasmReady = null;
    throw error;
  });
  return wasmReady;
}

/** What the connected keyboard advertises, which is what lets a file's effect,
 *  palette and parameter *names* resolve to the indices the protocol uses.
 *
 *  Reading every effect's parameter list costs one request per effect, so this
 *  is built on demand rather than during connect. Firmware predating the
 *  parameter surface rejects the request outright. Once the extension is
 *  advertised, a failed parameter read makes an export incomplete and must be
 *  reported rather than silently represented as an effect with no parameters. */
export async function loadCatalog(
  session: RynkSession,
  state: Pick<DocumentState, "reports">,
  effectNames: string[],
  paletteNames: string[],
): Promise<ExtensionCatalog> {
  if (state.reports.lighting.extension === null) return { effects: [], palettes: [], params: [] };
  const params: EffectParamSet[] = [];
  for (let effect = 0; effect < effectNames.length; effect += 1) {
    const items = await session.lighting.extensionParams(effect);
    if (items.length > 0) params.push({ effect, name: effectNames[effect], params: items });
  }
  return { effects: effectNames, palettes: paletteNames, params };
}

/** What a file is made from: what the keyboard held, what you want and what it
 *  reported and the notes kept beside it (a `WorkbenchState` holds all four). */
export interface DocumentState {
  base: KeyboardImage;
  want: KeyboardImage;
  reports: Reports;
  notes: LayoutNotes;
}

/** What you want as a snapshot, which is what an export renders and what an
 *  imported document is compared against: the keys, tables, lights, rules and
 *  pointing alike (a drafted change is saved; the keyboard's copy is not).
 *
 *  Lighting is present only when the device has the durable surfaces a file
 *  describes. A device without them still exports a keymap, which is the whole
 *  of a MoErgo document anyway. */
export function snapshotFromState(
  state: Pick<DocumentState, "want" | "reports">,
  bluetoothName?: string,
): RuntimeSnapshot {
  const layerSize = state.want.layers[0]?.length;
  const board = layerSize === undefined ? undefined : boardForMatrixCells(layerSize);
  if (board === undefined || state.want.layers.some((layer) => layer.length !== layerSize)) {
    throw new Error(`Cannot export unsupported or inconsistent matrix size ${layerSize ?? 0}.`);
  }
  // The lighting section is the records' (sync/kinds), each with its keys;
  // a keyboard without a lighting state or layer scenes has none. A file holds
  // each blink at the duty it runs at (a stored 128 is 100).
  const lighting =
    state.reports.lighting.state === null || (state.want.layerPolicy ?? null) === null
      ? undefined
      : withBlinkDuties(filedIn(state.want, state.reports, "lighting") as unknown as Lighting);
  return {
    // The device reports no BLE advertising name and the renderer does not fall
    // back to the file being replaced, so a round-trip only keeps one a caller
    // carries over from the document it parsed.
    bluetooth_name: bluetoothName,
    rows: board.rows,
    cols: board.cols,
    // The keys, the default layer and the layer names (undefined where the firmware keeps
    // none, which leaves an export taking its labels from the file being
    // replaced), as their records put them (sync/kinds).
    ...(filedIn(state.want, state.reports, "top") as Pick<RuntimeSnapshot, FiledTopKey>),
    lighting,
    pointing: state.want.pointing ? normalizePointingConfig(state.want.pointing) : undefined,
    // Live state always describes all three, so an export never renders a file
    // that would read as "leave them alone" when it meant to record them.
    // The parts a record defines (sync/kinds) go under their own file keys.
    behaviors: recordedIn(state.want, state.reports, "behaviors"),
  };
}

type BehaviorSection = NonNullable<RuntimeSnapshot["behaviors"]>;
type Lighting = NonNullable<RuntimeSnapshot["lighting"]>;
/** The top-level keys the records put in a file (sync/kinds): every key `snapshotFromState`
 *  does not write out itself, so a new one fails to compile until a record or that function
 *  says what goes in it. */
type FiledTopKey = Exclude<keyof RuntimeSnapshot, "bluetooth_name" | "rows" | "cols" | "lighting" | "pointing" | "behaviors">;

/** What the records with a file place put in a file section, by their file keys. */
function filedIn(image: KeyboardImage, reports: FileReports, section: FileSection): Record<string, unknown> {
  return Object.assign({}, ...ITEM_RECORDS.flatMap(({ file }) => (file?.section === section ? [file.out(image, reports)] : []))) as Record<string, unknown>;
}
/** What the records put in a file's behaviors section, each key of it a
 *  record's: the parts stored whole under their one key, the items named by
 *  index (profiles, slots) as their place says. */
function recordedIn(image: KeyboardImage, reports: FileReports, section: "behaviors"): BehaviorSection {
  // A part the keyboard lacks (absent) or could not read (null) says nothing.
  const entries = WHOLE_ITEMS.flatMap((record) => (record.file?.section === section ? [[record.file.key, image[partOf(record)] ?? undefined] as const] : []));
  return { ...Object.fromEntries(entries), ...filedIn(image, reports, section) } as unknown as BehaviorSection;
}

/** A behaviors section that says nothing about any table: each left as the keyboard holds it. */
export function emptyBehaviors(): BehaviorSection {
  const keys = [
    ...WHOLE_ITEMS.flatMap(({ file }) => (file?.section === "behaviors" ? [file.key] : [])),
    ...ITEM_RECORDS.flatMap(({ file }) => (file?.section === "behaviors" ? file.keys : [])),
  ];
  return Object.fromEntries(keys.map((key) => [key, undefined])) as unknown as BehaviorSection;
}

export function detectFormat(text: string): ConfigFormat {
  return detect_config_format(text);
}

/** The advertised topology in the shape the parser reads it in. A document that
 *  addresses lighting by `key`, by zone, or with `all` can only be lowered to
 *  emitter ids against the board that has them, so every parse that can reach a
 *  keyboard passes this; a device with no lighting advertises no LEDs, and
 *  omitting it there keeps the parser's own "no topology" wording. */
function topologyInput(topology: LightingTopology): KeyTopologyInput | undefined {
  if (topology.leds.length === 0) return undefined;
  return {
    revision: topology.revision,
    keys: topology.keys,
    leds: topology.leds.map(({ id, key, zone_start, zone_len }) => ({
      id,
      key,
      zone_start,
      zone_len,
    })),
    zones: topology.zones,
    zone_memberships: topology.zoneMemberships,
  };
}

/** MoErgo JSON that means something the converter refuses as written, in the
 *  form it reads with the same meaning: a hold-tap's quick tap or prior idle
 *  off with -1 (ADR 0065), a key named by one of ZMK's other names (ADR 0066). */
function asTheConverterReads(text: string): string {
  return withKnownKeyNames(withOffTimings(text));
}

/** Parse and fully validate a document before anything is written. A document
 *  that cannot be represented fails here, naming the exact layer and key, so a
 *  bad file never leaves the keyboard half-written. */
export function parseDocument(
  text: string,
  catalog: ExtensionCatalog,
  topology?: LightingTopology,
): ParsedConfig {
  // A file saved before exports clamped may hold a blink's duty above 100.
  const duties = withFileBlinkDuties(asTheConverterReads(text));
  const parsed = parse_config_document(duties.text, catalog, topology && topologyInput(topology));
  return duties.notes.length === 0 ? parsed : { ...parsed, notes: [...parsed.notes, ...duties.notes] };
}

/** The snapshot with "No" for each key read as `Unknown` (session/link-keys.ts), which keys and forks hold. */
function withoutUnknownKeys(snapshot: RuntimeSnapshot): FileSnapshot {
  const known = (key: KeyAction) => (typeof key === "object" && "Unknown" in key ? "No" : key);
  const { behaviors } = snapshot;
  return {
    ...snapshot,
    layers: snapshot.layers.map((keys) => keys.map(known)),
    behaviors: behaviors && {
      ...behaviors,
      forks: behaviors.forks?.map((fork) => ({ ...fork, trigger: known(fork.trigger), negative_output: known(fork.negative_output), positive_output: known(fork.positive_output) })),
    },
  };
}

/** Render live state as a document. `previous` is the file being replaced: it
 *  carries the layer ids, and the labels for slots the firmware reports vacant
 *  or does not store; for MoErgo output it is also the template that preserves
 *  the editor-owned sections — macros, combos, custom behaviors, the
 *  document's identity — that Rynk never sees. */
export function renderDocument(
  snapshot: RuntimeSnapshot,
  catalog: ExtensionCatalog,
  format: ConfigFormat,
  previous?: string,
): string {
  // Neither format has a key this app does not know: its place says nothing, and Guard's check of the file names it.
  // The template is read the same way, so its behaviors are found again, not replaced.
  return render_config_as(withoutUnknownKeys(snapshot), catalog, format, previous === undefined ? undefined : asTheConverterReads(previous));
}
