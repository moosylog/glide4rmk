import type { BoardEnrichment } from "../keyboard";
import type { KeyGroups } from "./key-groups";
import type { AddOnPlace } from "./add-ons";
import type { MagicLayerTable } from "./magic-layer";

export interface BoardDocumentTools {
  codec: "moergo";
  formats: readonly ("toml" | "moergo-json")[];
  importHint: string;
  migrationTarget?: { id: string; name: string };
  /** How long a layer of this board's MoErgo JSON is: how a file that names no keyboard is told apart. */
  moergoLayerLengths: readonly number[];
  /** The layout file a new layout for this board is (ADR 0067): opened as Open opens it. */
  newLayout?: string;
}

export type BootloaderTarget =
  | { kind: "central" }
  | { kind: "peripheral"; slot: number };

/** A release service understood by the firmware updater. Additional source
 * kinds can be added without changing board detection or the installer. */
export interface FirmwareReleaseSource {
  kind: "github-latest-release";
  repository: string;
  label: string;
}

/** One independently flashable processor belonging to a board profile. */
export interface FirmwareTarget {
  id: string;
  label: string;
  /** Preferred-first release locations. An archive entry is verified only
   * after its containing release asset passes the release digest check. */
  locations: readonly {
    /** JavaScript regular-expression source matched against release asset names. */
    assetPattern: string;
    /** Optional regular-expression source selecting one file inside a ZIP asset. */
    archiveEntryPattern?: string;
  }[];
  /** UF2 family every block in the downloaded image must carry. */
  uf2FamilyId: number;
  bootloader: BootloaderTarget;
  /** Mounted UF2 volume names accepted for this processor. */
  volumeLabels: readonly string[];
}

export interface FirmwareUpdateProfile {
  source: FirmwareReleaseSource;
  targets: readonly FirmwareTarget[];
}

/** A board's lights: which LED sits under each key, and the zones they form.
 *  The simulated and offline boards take their lighting topology from it. */
export interface BoardLeds {
  /** Chain entries on each half; the left half is chain 0.., the right half starts here. */
  perHalf: number;
  /** The LED-chain index under each key, by matrix "row,col". */
  byKey: Readonly<Record<string, number>>;
  /** The keys ("row,col") of the thumb clusters. */
  thumbKeys: readonly string[];
  /** The zones the firmware names, by id; `covers` says which LEDs are in each. */
  zones: readonly { id: number; name: string; covers: "left" | "right" | "thumbs" | "all" }[];
}

/** What an RMK build holds. Every number is required, so a new profile cannot
 *  forget one. */
export interface BoardBuild {
  /** Layer slots, used or not. */
  layers: number;
  bleProfiles: number;
  combos: number;
  /** Keys that form one combo. */
  comboKeys: number;
  macros: number;
  /** Bytes all macros share. */
  macroBytes: number;
  /** Tap-hold (tap pattern) slots, and the patterns each holds. */
  morses: number;
  patternsPerMorse: number;
  forks: number;
  /** Named tap-hold timing profiles. */
  morseProfiles: number;
  /** The "other hand" keys all timings share. */
  holdTriggerKeys: number;
  autoMouseLayers: number;
  /** Conditional light rules (status lights). */
  lightRules: number;
  /** Per-key lights stored, all layers together. */
  sceneCells: number;
  /** The different lights (colour and effect) those cells may use at once. */
  sceneEffects: number;
  /** Try-out (overlay) lights held at once; absent: one per LED. */
  tryOutLights?: number;
}

/** Optional product knowledge; protocol capabilities remain authoritative. */
export interface BoardProfile {
  id: string;
  name: string;
  identity: { vendorId: number; productId: number; productName: string };
  matrix: { rows: number; cols: number };
  enrichment: BoardEnrichment;
  documents?: BoardDocumentTools;
  /** Named board-reserved User actions that the key editor can bind safely. */
  userActions?: readonly {
    id: number;
    label: string;
    hint: string;
    danger?: boolean;
    /** The key picture it shows (a name in ui/shared/keyface/keyIconData.ts). */
    icon?: string;
  }[];
  /** Where each key sits, by matrix "row,col", for the simulated and offline boards: its centre in
   *  key units and its clockwise rotation about it. A connected board reports its own. */
  keyCenters?: Readonly<Record<string, { x: number; y: number; r: number }>>;
  /** Its LEDs, one per key (ADR 0089). */
  leds?: BoardLeds;
  /** MoErgo's Magic layer: its keys and status lights (ADR 0035). */
  magicLayer?: MagicLayerTable;
  /** The limits of GLIDE4RMK's standard firmware for this board, for the
   *  simulated and offline boards. A connected keyboard says for itself. */
  build?: BoardBuild;
  /** Where its letter block, home row, thumbs and number row sit (ADR 0027). */
  keyGroups?: KeyGroups;
  /** The places it has for add-ons, built in or a module a layout turns on (ADR 0028). */
  addOns?: readonly AddOnPlace[];
  /** The source pin its firmware's application is built from (`CLIENT_REVS`); absent: plain RMK. */
  appSource?: string;
  /** Optional, declarative route from this device identity to trusted firmware. */
  firmware?: FirmwareUpdateProfile;
}

/** What a board's profile brings to what screens offer (`offer`, ADR 0054); no profile brings nothing. */
export function offerFactsOf(profile: BoardProfile | null | undefined): { magicLayer: boolean; firmwareUpdates: boolean } {
  return { magicLayer: Boolean(profile?.magicLayer), firmwareUpdates: Boolean(profile?.firmware) };
}
