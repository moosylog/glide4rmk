// What a session open produces: the keyboard (or the file) read once, before
// the workbench mounts. The offline workspace builds one, the connect flow
// builds one, and the workbench opens on it (workbench/open.ts).

import type {
  BatteryStatus,
  ConnectionStatus,
  DeviceCapabilities,
  DeviceInfo,
  LedIndicator,
  LightingCapabilities,
  LightingCompiledSceneStatus,
  LightingConditionalSceneCell,
  LightingControls,
  LightingExtension,
  LightingExtensionLayers,
  LightingOutputModeState,
  LightingRuntimeConditionalSceneStatus,
  LightingSceneCell,
  LightingSceneStatus,
  LightingSceneStyleStatus,
  LightingState,
  MaintenanceMode,
  ModifierCombination,
  BuildInfo,
  ProtocolVersion,
  PointingCapabilities,
  SplitTransportState,
} from "../model/wire";
import type { LightingTopology, RynkSession } from "./types";
import type { BoardProfile } from "../model/boards";
import type { KeyboardModel } from "../model/keyboard";
import type { KeyboardImage, ReadPart, ReadSizes } from "../sync";

/** Everything loaded during the connect flow, before the workbench mounts. */
export interface ConnectedBundle {
  /** Optional board-specific tools, resolved once from identity and geometry. */
  boardProfile?: BoardProfile;
  session: RynkSession;
  /** What the keyboard (or the file) stores, read as Send reads it (`readImage`,
   *  sync/read.ts) with the lighting reports' parts: what the workbench opens
   *  with as both what it holds and what you want. No part is read twice. */
  image: KeyboardImage;
  /** Configuration-bearing reads that failed while opening this snapshot.
   *  Export must refuse to turn their fallback values into a lossy file. */
  incompleteReads?: string[];
  /** The parts this firmware has no command for: empty in the image without
   *  being empty on the keyboard (the combos of standard RMK). */
  lacks?: readonly ReadPart[];
  /** Present only for a local file workspace, never for a connected keyboard. */
  workspace?: {
    name: string;
    sourceText: string | null;
    format: "toml" | "moergo-json";
    /** Whose limits it is held to: those a keyboard of this board last
     *  reported, or the profile's standard firmware. */
    limits?: "keyboard" | "standard";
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
  /** Why the pointing read failed, when it failed for a reason other than the
   *  firmware answering that it does not know the command. null means the read
   *  succeeded, or the firmware genuinely has no runtime pointing support. */
  pointingReadError?: string | null;
  /** Optional pointing modes understood by this firmware revision. */
  pointingCapabilities: PointingCapabilities | null;
  currentLayer: number;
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
  /** null when the firmware has no layer-scene support (local-preset mode). */
  sceneStatus: LightingSceneStatus | null;
  /** Distinct-effect style pool status; null when scenes are absent or firmware predates GetLightingSceneStyleStatus. */
  sceneStyleStatus: LightingSceneStyleStatus | null;
  /** Immutable layer scenes compiled into this firmware build. */
  compiledSceneStatus: LightingCompiledSceneStatus | null;
  compiledScenes: LightingSceneCell[];
  conditionalScenes: LightingConditionalSceneCell[];
  lightingControls: LightingControls;
  /** Mutable ordered conditional table. null when the firmware has no such
   *  table at all — distinct from a supported-but-empty table ([] cells). */
  runtimeConditionalStatus: LightingRuntimeConditionalSceneStatus | null;
  /** null when the firmware has no extension-effects support. */
  lightingExtension: LightingExtension | null;
  lightingExtensionLayers: LightingExtensionLayers | null;
  /** Static extension name lists; empty when lightingExtension is null. */
  extensionEffectNames: string[];
  extensionPaletteNames: string[];
  /** Largest effect program the extension's Custom effect runs; null when the firmware runs none. */
  programCapacity: number | null;
  morseProfileCapacity: number;
  /** The slot counts the read found (`ReadSizes`, sync/read.ts): a file's
   *  entries for a sized item may not outnumber them. */
  sizes: ReadSizes;
  ledIndicator: LedIndicator | null;
  /** null only when legacy firmware lacks GetModifierState. */
  modifierState: ModifierCombination | null;
}

