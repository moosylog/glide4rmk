import type { BoardDocumentTools, BoardProfile } from "../profile";
import { GLOVE80_LEDS, glove80Enrichment } from "../glove80";
import { GO60_KEY_CENTERS, GO60_LEDS, go60Enrichment } from "../go60";
import { GLOVE80_KEY_GROUPS, GO60_KEY_GROUPS } from "../key-groups";
import { GLOVE80_ADD_ONS, GO60_ADD_ONS } from "../add-ons";
import { GLOVE80_MAGIC_LAYER, GO60_MAGIC_LAYER } from "../magic-layer";
import { GLOVE80_NEW_LAYOUT, GO60_NEW_LAYOUT } from "../new-layouts";

const documentTools = (
  id: string,
  name: string,
  moergoLayerLengths: readonly number[],
  newLayout: string,
): BoardDocumentTools => ({
  codec: "moergo",
  formats: ["toml", "moergo-json"],
  importHint: "Import a Glove80 or Go60 TOML, or MoErgo JSON; shared physical keys transfer between boards",
  migrationTarget: { id, name },
  moergoLayerLengths,
  newLayout,
});

// moergo-rmk (flake.lock's pin): crates/*-rmk/keyboard.toml, and rmk's
// defaults for what it does not set (rmk-config src/lib.rs
// `RmkConstantsConfig::default`, src/resolved/behavior.rs). Scene cells and
// rules: crates/*-rmk/src/central.rs; the different lights the cells share:
// rmk SCENE_STYLE_CAP (rmk/src/lighting/standard/scenes.rs).
const standardBuild = {
  layers: 16,
  combos: 32,
  comboKeys: 4,
  macros: 32,
  macroBytes: 256,
  morses: 64,
  patternsPerMorse: 8,
  forks: 8,
  morseProfiles: 16,
  holdTriggerKeys: 16,
  autoMouseLayers: 2,
  lightRules: 200,
  sceneCells: 160,
  sceneEffects: 64,
  tryOutLights: 64,
} as const;

const releaseSource = {
  kind: "github-latest-release" as const,
  repository: "colonelpanic8/moergo-config",
  label: "GLIDE4RMK MoErgo releases",
};

const bleUserActions = [
  {
    id: 10,
    label: "Bluetooth · clear active / selected",
    hint: "Tap alone for the active profile; hold with a profile key to clear and activate that slot · U10",
    danger: true,
    icon: "bt-clr",
  },
  {
    id: 11,
    label: "Bluetooth · clear all profiles",
    hint: "Forget every host pairing while preserving split-half and dongle bonds · U11",
    danger: true,
    icon: "bt-clr-all",
  },
] as const;

export const MOERGO_PROFILES: readonly BoardProfile[] = [
  {
    id: "glove80",
    name: "Glove80",
    appSource: "moergo-rmk",
    identity: { vendorId: 0x16c0, productId: 0x27db, productName: "Glove80" },
    matrix: { rows: 6, cols: 14 },
    enrichment: glove80Enrichment,
    keyCenters: glove80Enrichment.geometry,
    leds: GLOVE80_LEDS,
    documents: documentTools("go60", "Go60", [80], GLOVE80_NEW_LAYOUT),
    userActions: bleUserActions,
    magicLayer: GLOVE80_MAGIC_LAYER,
    build: { ...standardBuild, bleProfiles: 4 },
    keyGroups: GLOVE80_KEY_GROUPS,
    addOns: GLOVE80_ADD_ONS,
    firmware: {
      source: releaseSource,
      targets: [
        {
          id: "left",
          label: "Left / central half",
          locations: [{ assetPattern: "^glove80-rmk-.+-lh\\.uf2$" }],
          uf2FamilyId: 0x9807b007,
          bootloader: { kind: "central" },
          volumeLabels: ["GLV80LHBOOT"],
        },
        {
          id: "right",
          label: "Right / peripheral half",
          locations: [{ assetPattern: "^glove80-rmk-.+-rh\\.uf2$" }],
          uf2FamilyId: 0x9808b007,
          bootloader: { kind: "peripheral", slot: 0 },
          volumeLabels: ["GLV80RHBOOT"],
        },
      ],
    },
  },
  {
    id: "go60",
    name: "Go60",
    appSource: "moergo-rmk",
    identity: { vendorId: 0x16c0, productId: 0x27db, productName: "Go60" },
    matrix: { rows: 5, cols: 14 },
    enrichment: go60Enrichment,
    keyCenters: GO60_KEY_CENTERS,
    leds: GO60_LEDS,
    keyGroups: GO60_KEY_GROUPS,
    addOns: GO60_ADD_ONS,
    // 62: some exports add the trackpads' two slots to each layer.
    documents: documentTools("glove80", "Glove80", [60, 62], GO60_NEW_LAYOUT),
    magicLayer: GO60_MAGIC_LAYER,
    build: { ...standardBuild, bleProfiles: 3 },
    userActions: bleUserActions,
    firmware: {
      source: releaseSource,
      targets: [
        {
          id: "left",
          label: "Left / central half",
          locations: [
            { assetPattern: "^go60-rmk-.+-lh\\.uf2$" },
            { assetPattern: "^go60-rmk\\.zip$", archiveEntryPattern: "^go60-rmk-.+-lh\\.uf2$" },
          ],
          uf2FamilyId: 0x9809b007,
          bootloader: { kind: "central" },
          volumeLabels: ["GO60LHBOOT"],
        },
        {
          id: "right",
          label: "Right / peripheral half",
          locations: [
            { assetPattern: "^go60-rmk-.+-rh\\.uf2$" },
            { assetPattern: "^go60-rmk\\.zip$", archiveEntryPattern: "^go60-rmk-.+-rh\\.uf2$" },
          ],
          uf2FamilyId: 0x980ab007,
          bootloader: { kind: "peripheral", slot: 0 },
          volumeLabels: ["GO60RHBOOT"],
        },
      ],
    },
  },
];
