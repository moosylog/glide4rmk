// One test state: every test that needs a `WorkbenchState` builds it here, so a
// new state field is one edit. A test gives the slice of a bundle and of the
// state it is about; the rest is a neutral board (no keys, no lighting, no
// pointing), opened as the app opens a bundle (`initialWorkbenchState`). A real
// bundle (`openBundle`) can be given whole. Screens: `testWorkbench`
// (workbench.tsx); a running workbench: `withTestWorkbench` (harness.ts).

import type { LightingOverlayCell } from "../model/lighting-types";
import type { WorkbenchAction, WorkbenchState } from "../workbench/state";
import type { ConnectedBundle } from "../session/bundle";
import type { KeyboardImage } from "../sync";
import { initialWorkbenchState, reportedParts } from "../workbench/initial-state";
import { keptWant } from "../workbench/draft/base";
import { paintEdit } from "../workbench/lighting-drafts";

/** Every field optional, all the way down; field names and types still checked. */
export type DeepPartial<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends ReadonlyArray<infer U>
    ? ReadonlyArray<DeepPartial<U>>
    : T extends object
      ? { [K in keyof T]?: DeepPartial<T[K]> }
      : T;

export interface TestStateParts {
  bundle?: DeepPartial<ConnectedBundle>;
  state?: DeepPartial<WorkbenchState>;
}

/** What a board with nothing on it stores: one empty layer, empty tables. */
function neutralImage(): KeyboardImage {
  return {
    metadata: [],
    layers: [[]],
    encoders: [[]],
    defaultLayer: 0,
    combos: [],
    morse: [],
    forks: [],
    macroOps: [],
    behaviorOptions: null,
    autoMouseLayers: [],
    scenes: [],
    runtimeConditionalScenes: [],
    wakeLayers: 0,
    pointing: null,
    holdTriggerPositions: [],
  };
}

/** A board with nothing on it: the defaults every override starts from. */
function neutralBundle(): Record<string, unknown> {
  return {
    session: { kind: "offline" },
    model: {
      name: "Test board",
      variantIndex: 0,
      bounds: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
      keys: [],
      encoders: [],
      pointingDevices: [],
      zones: [],
      topologyRevision: 0,
    },
    topology: { leds: [], zones: [], zoneMemberships: [], revision: 0 },
    caps: {
      num_layers: 1,
      num_rows: 1,
      num_cols: 1,
      num_encoders: 0,
      max_combos: 0,
      max_morses: 0,
      max_patterns_per_key: 0,
      max_forks: 0,
      macro_space_size: 0,
      num_split_peripherals: 0,
      num_ble_profiles: 0,
      is_split: false,
    },
    image: neutralImage(),
    build: null,
    lightingCaps: null,
    overlayReadSupported: false,
    pointingCapabilities: null,
    currentLayer: 0,
    activeLayers: [0],
    layerStateComplete: true,
    battery: "Unavailable",
    peripheralBattery: "Unavailable",
    connection: null,
    maintenanceMode: null,
    splitTransport: null,
    lightingState: null,
    lightingOutputMode: null,
    overlay: [],
    sceneStatus: null,
    sceneStyleStatus: null,
    compiledSceneStatus: null,
    compiledScenes: [],
    conditionalScenes: [],
    lightingControls: { wake_layers: 0 },
    runtimeConditionalStatus: null,
    lightingExtension: null,
    lightingExtensionLayers: null,
    programCapacity: null,
    morseProfileCapacity: 0,
    sizes: { holdTriggerPositions: 0 },
    ledIndicator: null,
    modifierState: null,
  };
}

/** The bundle a test opens: the neutral board with `given` on top; caps, model and
 *  image merge their fields. */
export function testBundle(given: DeepPartial<ConnectedBundle> = {}): ConnectedBundle {
  const base = neutralBundle();
  const parts = given as Record<string, unknown>;
  const bundle = {
    ...base,
    ...parts,
    caps: { ...(base.caps as object), ...(parts.caps as object | undefined) },
    model: { ...(base.model as object), ...(parts.model as object | undefined) },
  } as unknown as ConnectedBundle; // the one cast: neutral defaults stand in for a board
  // What it stores holds the parts its lighting reports carry, as a read does.
  const reported = reportedParts({
    state: bundle.lightingState,
    outputMode: bundle.lightingOutputMode,
    extension: bundle.lightingExtension,
    extensionLayers: bundle.lightingExtensionLayers,
    params: {},
  });
  return { ...bundle, image: { ...(base.image as KeyboardImage), ...reported, ...(parts.image as Partial<KeyboardImage> | undefined) } };
}

/** The workbench state for a test: the bundle opened, with `state` on top. The
 *  lighting and device reports, the link, the view (its busy flags and try-out lights) and the layout notes merge their fields, so a test names only
 *  the ones it needs. What you want is the opened image with the parts the
 *  lighting reports given hold, and the test's `want` on top. What the keyboard
 *  holds is what you want, with the parts of `base` the test gives on top: a
 *  test drafts a change by giving the base the old value. */
export function testState(parts: TestStateParts = {}): WorkbenchState {
  const initial = initialWorkbenchState(testBundle(parts.bundle));
  const overrides = parts.state as Partial<WorkbenchState> | undefined;
  // A field the state does not have is a mistake TypeScript misses when the
  // overrides are built apart from the call: say so instead of ignoring it.
  const unknown = Object.keys(overrides ?? {}).filter((field) => !(field in initial));
  if (unknown.length > 0) throw new Error(`testState: no state field ${unknown.join(", ")}; what you want goes in \`want\``);
  const opened = {
    ...initial,
    ...overrides,
    reports: {
      lighting: { ...initial.reports.lighting, ...overrides?.reports?.lighting },
      device: { ...initial.reports.device, ...overrides?.reports?.device },
    },
    link: {
      ...initial.link,
      ...overrides?.link,
      busy: { ...initial.link.busy, ...overrides?.link?.busy },
      tryOut: { ...initial.link.tryOut, ...overrides?.link?.tryOut },
    },
    notes: { ...initial.notes, ...overrides?.notes },
    view: { ...initial.view, ...overrides?.view },
  };
  const want: KeyboardImage = { ...initial.want, ...reportedParts(opened.reports.lighting), ...overrides?.want };
  const base: KeyboardImage = { ...want, ...overrides?.base };
  return { ...opened, base, want: keptWant(base, want) };
}

/** The action that paints `paint` on a layer's lights and erases `erase`, as an edit of what you want. */
export function paintAction(
  state: Pick<WorkbenchState, "want">,
  layer: number,
  paint: readonly LightingOverlayCell[],
  erase: readonly number[] = [],
): WorkbenchAction {
  return { type: "wantSet", values: [paintEdit(state, layer, paint, erase)] };
}
