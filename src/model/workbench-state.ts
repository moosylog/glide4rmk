// The shape of an open workbench: what a connect bundle holds, the state the
// reducer keeps, and the actions that change it. Pure types, so the document and
// transfer layers can describe a workbench without importing the screen.
//
// Interim home: these types mix domain state (layers, tables, lighting) with
// application state (mode, selection, history). They are split in a
// later phase. The reducer and io that use them are in src/workbench (ADR 0017).

import type { MacroOp } from "../vendor/rynk-wasm/rynk_wasm";
import type {
  AutoMouseLayerConfig,
  BatteryStatus,
  BehaviorConfig,
  BehaviorOptions,
  ComboDefinition,
  ConnectionStatus,
  DeviceCapabilities,
  DeviceInfo,
  EncoderAction,
  Fork,
  KeyAction,
  LedIndicator,
  LightingCapabilities,
  LightingCompiledSceneStatus,
  LightingConditionalSceneCell,
  LightingControls,
  LightingExtension,
  LightingExtensionLayers,
  LightingOverlayCell,
  LightingOutputModeState,
  LightingRuntimeConditionalSceneStatus,
  LightingSceneCell,
  LightingSceneStatus,
  LightingSceneStyleStatus,
  LightingState,
  MaintenanceMode,
  ModifierCombination,
  Morse,
  MorseHoldTriggerPosition,
  MorseProfileEntry,
  BuildInfo,
  ProtocolVersion,
  PointingConfig,
  PointingCapabilities,
  SplitTransportState,
} from "../vendor/rynk-wasm/rynk_wasm";
import type {
  LayerMetadata,
  LightingTopology,
  RuntimeLightingRule,
  RynkSession,
} from "../session/types";
import type { BoardProfile } from "./boards";
import type { KeyboardModel } from "./keyboard";
import type { KeyboardImage, PatchEntry, SyncItem } from "../sync";
import type { History, LayoutNotes } from "./history";
import type { BusyFlags, WriteProgress } from "./busy-state";
import type { ReportedPart, Reports } from "./reports";

/** The screen on show: one section of one area (src/ui/areas.ts). */
export type Mode =
  | "keymap"
  | "combos"
  | "morse"
  | "macros"
  | "forks"
  | "profiles"
  | "transforms"
  | "device"
  | "usage";

/** Which lights a preview shows: the keyboard as it is now (its active layers
 *  and the overlay), or one layer's scene table. */
export type LightingTarget = "overlay" | number;

export type Selection =
  /** `more`: the other keys selected with this one, which is the last one
   *  selected and the one the key editor shows (model/key-selection.ts). */
  | { type: "key"; row: number; col: number; more?: ReadonlyArray<{ row: number; col: number }> }
  | { type: "encoder"; id: number }
  | { type: "pointing"; id: number }
  /** A combo open in Focus Mode: key clicks add or remove its keys. */
  | { type: "combo"; index: number };

/** Everything loaded during the connect flow, before the workbench mounts. */
export interface ConnectedBundle {
  /** Optional board-specific tools, resolved once from identity and geometry. */
  boardProfile?: BoardProfile;
  session: RynkSession;
  /** Configuration-bearing reads that failed while opening this snapshot.
   *  Export must refuse to turn their fallback values into a lossy file. */
  incompleteReads?: string[];
  /** Present only for a local file workspace, never for a connected keyboard. */
  workspace?: {
    name: string;
    sourceText: string | null;
    format: "toml" | "moergo-json";
  };
  model: KeyboardModel;
  /** The advertised emitter topology, kept alongside the derived model: it is
   *  what lets a document's `key`, zone and `all` lighting targets resolve. */
  topology: LightingTopology;
  info: DeviceInfo;
  caps: DeviceCapabilities;
  protocol: ProtocolVersion;
  /** Application-defined build identity. null on firmware that has no
   *  `GetBuildInfo`, which is not a fault — it just cannot be compared. */
  build: BuildInfo | null;
  lightingCaps: LightingCapabilities | null;
  overlayReadSupported: boolean;
  layers: KeyAction[][];
  /** null when firmware predates persistent logical layer metadata. */
  layerMetadata: LayerMetadata[] | null;
  /** null when a complete runtime pointing-reference read was unavailable. */
  pointingConfig: PointingConfig | null;
  /** Why the pointing read failed, when it failed for a reason other than the
   *  firmware answering that it does not know the command. null means the read
   *  succeeded, or the firmware genuinely has no runtime pointing support. */
  pointingReadError?: string | null;
  /** Optional pointing modes understood by this firmware revision. */
  pointingCapabilities: PointingCapabilities | null;
  currentLayer: number;
  defaultLayer: number;
  activeLayers: number[];
  layerStateComplete: boolean;
  battery: BatteryStatus;
  peripheralBattery: BatteryStatus;
  connection: ConnectionStatus | null;
  /** null when legacy firmware lacks GetMaintenanceMode or on a file. */
  maintenanceMode: MaintenanceMode | null;
  /** null when legacy firmware lacks GetSplitTransport, on a non-split board or on a file. */
  splitTransport: SplitTransportState | null;
  lightingState: LightingState | null;
  lightingOutputMode: LightingOutputModeState | null;
  overlay: LightingOverlayCell[];
  /** null when the firmware has no layer-scene support (local-preset mode). */
  sceneStatus: LightingSceneStatus | null;
  /** Distinct-effect style pool status; null when scenes are absent or firmware predates GetLightingSceneStyleStatus. */
  sceneStyleStatus: LightingSceneStyleStatus | null;
  /** On-device scene table; always empty when sceneStatus is null. */
  scenes: LightingSceneCell[];
  /** Immutable layer scenes compiled into this firmware build. */
  compiledSceneStatus: LightingCompiledSceneStatus | null;
  compiledScenes: LightingSceneCell[];
  conditionalScenes: LightingConditionalSceneCell[];
  lightingControls: LightingControls;
  /** Mutable ordered conditional table. null when the firmware has no such
   *  table at all — distinct from a supported-but-empty table ([] cells). */
  runtimeConditionalStatus: LightingRuntimeConditionalSceneStatus | null;
  runtimeConditionalScenes: RuntimeLightingRule[];
  /** null when the firmware has no extension-effects support. */
  lightingExtension: LightingExtension | null;
  lightingExtensionLayers: LightingExtensionLayers | null;
  /** Static extension name lists; empty when lightingExtension is null. */
  extensionEffectNames: string[];
  extensionPaletteNames: string[];
  /** Largest effect program the extension's Custom effect runs; null when the firmware runs none. */
  programCapacity: number | null;
  /** The loaded effect program; empty when none is loaded or the firmware runs none. */
  effectProgram: number[];
  /** Advanced tables; empty arrays when the device reports zero capacity. */
  combos: ComboDefinition[];
  morse: Morse[];
  forks: Fork[];
  macroOps: MacroOp[][];
  /** null when the device rejected the read (feature-gated out). */
  behavior: BehaviorConfig | null;
  behaviorOptions: BehaviorOptions | null;
  morseProfileCapacity: number;
  morseProfiles: MorseProfileEntry[];
  /** null when firmware predates runtime positional hold triggers. */
  morseHoldTriggerPositionCapacity: number | null;
  morseHoldTriggerPositions: MorseHoldTriggerPosition[];
  autoMouseLayerCapacity: number;
  autoMouseLayers: AutoMouseLayerConfig[];
  ledIndicator: LedIndicator | null;
  /** null only when legacy firmware lacks GetModifierState. */
  modifierState: ModifierCombination | null;
}

/** The slot tables: combos, morse (tap patterns) and forks. */
export type SlotKind = "combos" | "morse" | "forks";

export type SlotValueOf<K extends SlotKind> = K extends "combos"
  ? ComboDefinition
  : K extends "morse"
    ? Morse
    : Fork;

export interface WorkbenchState {
  /** What the keyboard (or the file) held at the last read, read-back or save. */
  base: KeyboardImage;
  /** What you want; the draft is its difference from `base` (ADR 0018, 0058).
   *  Every edit, commit, Undo and read sets it (`withWant`, workbench/draft/base.ts).
   *  The screens read it, or a selector in model/wanted.ts. */
  want: KeyboardImage;
  /** For each drafted item the keyboard changed after you did: the value your
   *  change was based on, which Send's three-way check starts from (ADR 0012). */
  basedOn: readonly { item: SyncItem; value: unknown }[];
  mode: Mode;
  uiLayer: number;
  /** What the keyboard reported (model/reports.ts): its lighting reports and
   *  device reports, never drafted or sent; read through `lightingReportsOf`,
   *  `deviceOf` and the selectors in model/wanted.ts. */
  reports: Reports;
  /** Try-out lights as wanted, keyed by LED id: the overlay, never stored and
   *  outside the draft and the history; `io` sends them after a short pause.
   *  Follows the reported overlay while nothing waits to be sent. */
  tryOut: Record<number, LightingOverlayCell>;
  selection: Selection | null;
  /** Every commit, for Undo and Redo, in Draft, Live and a file alike (ADR 0018). */
  history: History;
  /** What the layout keeps beside the keys, never sent (`LayoutNotes`, model/history.ts):
   *  the behaviors' names and descriptions (ADR 0020), the add-on modules it turns on
   *  (ADR 0028) and the key groups the person marked (ADR 0057). */
  notes: LayoutNotes;
  /** Draft mode (ADR 0010): edits change what you want, and Send writes the
   *  difference; in Live each edit is written at once. */
  batchMode: boolean;
  /** What is being written and why the last write failed (model/busy-state.ts):
   *  read through `busyOf`, never drafted or sent. */
  busy: BusyFlags;
  /** LED ids to highlight (zone hover). */
  hoverLeds: number[] | null;
}

export type { ExtensionParamSet } from "./reports";

/** One staged parameter write: an ordinal within one effect's list. */
export interface ExtensionParamWrite {
  effect: number;
  index: number;
  value: number;
}

export type WorkbenchAction =
  | { type: "mode"; mode: Mode }
  | { type: "uiLayer"; layer: number }
  | { type: "select"; selection: Selection | null }
  /** Keys join or leave the keys selected on the keymap. */
  | { type: "selectKeys"; keys: ReadonlyArray<{ row: number; col: number }>; how: "add" | "remove" }
  /** Undo or Redo: what you want takes the step back or again. */
  | { type: "historyTravel"; direction: "undo" | "redo" }
  /** A Paint stroke opens (pointer down) or closes: its changes are one step. */
  | { type: "historyStroke"; open: boolean }
  | { type: "batchMode"; enabled: boolean }
  /** Draft edits: what you want changes; the keyboard is not written. */
  | { type: "keyStage"; layer: number; row: number; col: number; action: KeyAction }
  | { type: "encoderStage"; layer: number; id: number; action: EncoderAction }
  | { type: "slotStage"; kind: SlotKind; index: number; value: ComboDefinition | Morse | Fork }
  /** Everything you want set back to what the keyboard holds. */
  | { type: "batchDiscard" }
  /** These items of what you want set back to what the keyboard holds. */
  /** Draft edits of any stored item: these items as you want them. */
  | { type: "wantSet"; values: Array<{ item: SyncItem; value: unknown }> }
  /** An operation's result (ADR 0019): what you want, whole, as one step; `join`
   *  puts it in the last step (Live putting back a send that failed); a layer
   *  rewrite's `layerOrder` (destination → source slot) moves the layer on show with it. */
  | { type: "commit"; image: KeyboardImage; join?: boolean; layerOrder?: number[]; notes?: Partial<LayoutNotes> }
  /** Layout notes kept for this keyboard or read from a file (labels: ADR 0020,
   *  without those on empty slots; modules: ADR 0028): no step. */
  | { type: "notesLoaded"; notes: Partial<LayoutNotes> }
  /** Layout notes changed alone (an add-on turned on or off): one step. */
  | { type: "notesSet"; notes: Partial<LayoutNotes> }
  /** The keyboard was read (Send's read-back): the base is this image. `wrote`:
   *  the items the send wrote before it, now based on what was read. */
  | { type: "draftStored"; image: KeyboardImage; wrote?: SyncItem[] }
  /** A kept draft put back: each item based on `before`, wanted as `after`. */
  | { type: "draftRestore"; patch: PatchEntry[] }
  | { type: "batchApplyStart" }
  /** How far Send's writes have got (busy only, never drafted or kept). */
  | { type: "sendProgress"; progress: WriteProgress }
  | { type: "batchApplyDone"; error: string | null }
  | { type: "encoderLoaded"; layer: number; id: number; action: EncoderAction }
  | { type: "layerOperationStart" }
  | { type: "layerOperationDone" }
  | { type: "layerOperationError"; message: string }
  /** A layer's lighting draft: cells painted, LEDs erased, or back to what it stores. */
  | { type: "paint"; cells: LightingOverlayCell[]; layer: number }
  | { type: "erase"; ledIds: number[]; layer: number }
  | { type: "draftReset"; layer: number }
  | { type: "lightingBusy"; busy: boolean; error?: string | null }
  /** Try-out lights: changed here, sent (the overlay now holds `cells`), cleared, or not sent. */
  | { type: "tryOutSet"; cells: LightingOverlayCell[]; erase: number[] }
  | { type: "tryOutSent"; state: LightingState; cells: LightingOverlayCell[] }
  | { type: "tryOutCleared"; state: LightingState }
  | { type: "tryOutFailed"; error: string }
  | { type: "conditionalDraft"; cells: RuntimeLightingRule[] }
  | { type: "conditionalDraftReset" }
  | { type: "hoverLeds"; leds: number[] | null }
  | { type: "lightingStateSet"; state: LightingState }
  /** A realtime lighting write read back (ADR 0019): the keyboard holds these parts now; no step. */
  | { type: "realtimeStored"; parts: Partial<KeyboardImage>; lighting?: LightingState }
  | { type: "pointingDraftSet"; config: PointingConfig }
  | { type: "pointingDraftReset" }
  | { type: "pointingWriteStart" }
  | { type: "pointingWriteErr"; message: string }
  | { type: "pointingReloaded"; config: PointingConfig }
  /** What the keyboard reported: the part it carries (model/reports.ts); no step. */
  | { type: "reported"; part: ReportedPart };
