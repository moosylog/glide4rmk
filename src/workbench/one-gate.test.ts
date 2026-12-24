// The promise of GLIDE4RMK Guard (ADR 0126): every layout change passes the
// judge and is one Undo step. Every io call is listed here, so a new one does
// not type-check until it is named a change or not one.

import { describe, expect, it, vi } from "vitest";
import { renderDocument, snapshotFromState } from "../config/document";
import { layersInUse, readImport } from "../config/transfer";
import type { KeyAction } from "../model/wire";
import { emptyMorse } from "../model/slots";
import { addPointingDevice, normalizePointingConfig } from "../model/pointing";
import { glove80Board } from "../session/mock/glove80";
import { ortho60Board } from "../session/mock/ortho60";
import { offlineGlove80Catalog } from "../session/offline/glove80";
import { copyLayers } from "../operations/clip-layers";
import { serializeOf } from "../operations/clips";
import { readFlowFile } from "../operations/flows";
import { withTestWorkbench, type TestBoard, type TestWorkbench } from "../test/harness";
import { nodeJq } from "../test/jq";
import { draftSnapshot } from "./draft/changes";
import { factsOf } from "./apply";
import { ioFeaturesFor, type WorkbenchIo } from "./io";

const key = (code: string) => ({ Single: { Key: { Hid: code } } }) as KeyAction;
const red = { led_id: 3, red: 255, green: 0, blue: 0, effect: "Solid", ttl_ms: null } as never;

interface Change {
  /** Live keeps no draft. */
  draftOnly?: true;
  board?: TestBoard;
  /** What must already be there; its own steps are not counted. */
  before?: (bench: Bench) => Promise<unknown>;
  make: (bench: Bench) => Promise<{ ok: boolean }>;
}

interface Bench extends TestWorkbench {
  judge: ReturnType<typeof vi.fn>;
  steps: number;
}

const PLAIN: TestBoard = { fixture: "plain" };

const flip = ({ state }: TestWorkbench) => (JSON.stringify(state().want.layers[0][0]) === JSON.stringify(key("Q")) ? key("W") : key("Q"));
const rules = async ({ io }: TestWorkbench) => io.setRules([]);
const setKey = (bench: TestWorkbench) => bench.io.setKey(0, 0, 0, flip(bench));
const extension = ({ state }: TestWorkbench) => state().want.extension!;

const flow = () => {
  const read = readFlowFile(
    `runs_on = "glide4rmk"\nuid = "one_gate"\ntitle = "One gate"\nscript = '''\n{operations: [{name: "set_keys", input: {keys: [{layer: 0, row: 0, col: 0, action: {"Single": {"Key": {"Hid": "Q"}}}}]}}], report: {message: "Done.", log: []}}\n'''\n`,
    "shared/one-gate.flows",
  );
  if (!read.ok) throw new Error(read.message);
  return read.flow;
};

/** Each io call that changes the layout. */
type Changing =
  | "apply" | "setKey" | "writeKeys" | "setEncoder" | "setDefaultLayer" | "renameLayer" | "pasteLayers" | "moveLayer" | "deleteLayer"
  | "setSlot" | "setBehavior" | "setLightingState" | "setScenePolicy" | "setWakeLayers" | "setExtensionState" | "paintLights"
  | "setLayerLights" | "setRules" | "resetRules" | "setPointing" | "resetPointing" | "restoreDraft" | "importLayout" | "runFlow";
const CHANGES: Record<Changing, Change> = {
  apply: { make: ({ io }) => io.apply("set_keys", { keys: [{ layer: 0, row: 0, col: 0, action: key("Q") }] }) },
  setKey: { make: setKey },
  writeKeys: { make: ({ io }) => io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("Q") }, { layer: 0, row: 0, col: 1, action: key("W") }]) },
  setEncoder: { board: ortho60Board, make: ({ io }) => io.setEncoder(0, 0, { clockwise: key("Q"), counter_clockwise: key("W") }) },
  setDefaultLayer: { make: ({ io, state }) => io.setDefaultLayer(state().want.defaultLayer === 0 ? 1 : 0) },
  renameLayer: { make: ({ io }) => io.renameLayer(1, "Renamed") },
  pasteLayers: {
    board: PLAIN,
    make: ({ io, state, bundle }) =>
      io.pasteLayers(serializeOf({ kind: "layers", clip: copyLayers(state().want, factsOf(state(), { cols: bundle.caps.num_cols, features: ioFeaturesFor(bundle), ledNodes: {} }), [1]) })),
  },
  moveLayer: { board: PLAIN, make: ({ io }) => io.moveLayer(1, 2) },
  deleteLayer: {
    board: PLAIN,
    before: ({ io }) => io.apply("add_layer", { name: "Spare", after: 0 }),
    make: ({ io }) => io.deleteLayer(1),
  },
  setSlot: { make: ({ io }) => io.setSlot("morse", 0, { ...emptyMorse(), actions: [["Tap", key("Q")]] } as never) },
  setBehavior: {
    make: ({ io, state }) => io.setBehavior({ ...state().want.behavior!, combo_timeout_ms: state().want.behavior!.combo_timeout_ms + 10 }),
  },
  setLightingState: {
    make: ({ io, state }) => io.setLightingState({ ...state().want.lightingState!, output_brightness: state().want.lightingState!.output_brightness === 7 ? 8 : 7 }),
  },
  setScenePolicy: { make: ({ io, state }) => io.setScenePolicy(state().want.layerPolicy === "EffectiveOnly" ? "ActiveStack" : "EffectiveOnly") },
  setWakeLayers: { make: ({ io, state }) => io.setWakeLayers((state().want.wakeLayers ?? 0) ^ 2) },
  setExtensionState: {
    make: (bench) => bench.io.setExtensionState({ ...extension(bench), speed: extension(bench).speed === 33 ? 34 : 33 }),
  },
  paintLights: { make: ({ io }) => io.paintLights(0, [red]) },
  setLayerLights: { make: ({ io }) => io.setLayerLights(0, [red]) },
  setRules: { make: rules },
  resetRules: { before: rules, make: ({ io }) => io.resetRules() },
  setPointing: {
    board: ortho60Board,
    make: ({ io, state }) => io.setPointing(addPointingDevice(normalizePointingConfig(state().want.pointing!), 2)),
  },
  resetPointing: {
    board: ortho60Board,
    before: ({ io, state }) => io.setPointing(addPointingDevice(normalizePointingConfig(state().want.pointing!), 2)),
    make: ({ io }) => io.resetPointing(),
  },
  restoreDraft: {
    draftOnly: true,
    make: async (bench) => {
      await setKey(bench);
      const kept = draftSnapshot(bench.state())!;
      await bench.io.discard();
      bench.judge.mockClear();
      bench.steps = bench.state().history.past.length;
      return bench.io.restoreDraft(kept);
    },
  },
  importLayout: {
    make: async ({ io, state, bundle }) => {
      const catalog = offlineGlove80Catalog();
      const snapshot = structuredClone(layersInUse(snapshotFromState(state())));
      snapshot.layers[0][0] = key("Q");
      const text = renderDocument(snapshot, catalog, "toml");
      return (await io.importLayout(readImport({ text, bundle, state: state(), catalog }))).written;
    },
  },
  runFlow: { make: ({ io }) => io.runFlow(flow(), {}, { jq: nodeJq, board: { id: "glove80", cols: 14 }, has: () => true }) },
};

/** The rest, and why each is no change to judge. */
export const NOT_A_CHANGE: Record<Exclude<keyof WorkbenchIo, Changing>, string> = {
  setNotes: "notes only: one step, nothing to break",
  decorate: "key looks only: one step, nothing to break",
  travel: "Undo and Redo: judged, and move along the steps",
  applyBatch: "Send: judges the draft again",
  discard: "back to what the keyboard holds",
  forgetDraft: "drops a kept draft",
  setLive: "mode",
  beginStroke: "groups Paint into one step",
  endStroke: "groups Paint into one step",
  realtimeSettled: "read",
  checkOtherHalf: "read",
  loadEncoder: "read",
  refreshLayerState: "read",
  blockLayerDelete: "a message",
  refreshLighting: "read",
  loadExtensionParams: "read",
  reloadPointingConfig: "read",
  disconnect: "connection",
  switchBleProfile: "device setting (ADR 0056)",
  forgetBleProfile: "device setting (ADR 0056)",
  forgetAllBleProfiles: "device setting (ADR 0056)",
  setFollowCable: "device setting (ADR 0056)",
  setSplitLatency: "device setting (ADR 0056)",
  loadBleStatus: "read",
  refreshDeviceState: "read",
  rebootToBootloader: "device",
  resetStorage: "device",
};

describe.each(["draft", "live"] as const)("every change passes Guard and is one Undo step (%s)", (mode) => {
  it.each(Object.entries(CHANGES).filter(([, change]) => mode === "draft" || !change.draftOnly))("%s", async (_name, change) => {
    const judge = vi.fn(async () => ({ ok: true as const }));
    await withTestWorkbench(change.board ?? glove80Board, { mode, io: { judge } }, async (opened) => {
      const bench = Object.assign(opened, { judge, steps: 0 });
      await change.before?.(bench);
      judge.mockClear();
      bench.steps = bench.state().history.past.length;
      const done = await change.make(bench);
      expect(done).toMatchObject({ ok: true });
      await bench.io.realtimeSettled();
      expect(judge).toHaveBeenCalled();
      expect(bench.state().history.past).toHaveLength(bench.steps + 1);
    });
  });
});
