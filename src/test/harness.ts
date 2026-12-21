// One workbench for core tests: a board (a simulated one, a layout file opened
// on its own offline board, or a session a test made itself), opened the way the
// app opens it (`openBundle`), with the real reducer and the real `io`, in
// Draft or in Live. A test names its board and its mode, and what it is about.

import { readFileSync } from "node:fs";
import "./wasm";
import type { CapabilitySet } from "../capabilities";
import { mockProvider, type BoardSpec } from "../session/mock/board";
import type { OfflineBoardOptions } from "../session/offline/board";
import { openOfflineDocument } from "../session/offline/document";
import type { RynkSession } from "../session/types";
import type { WorkbenchAction, WorkbenchState } from "../workbench/state";
import type { ConnectedBundle } from "../session/bundle";
import type { IoOptions, WorkbenchIo } from "../workbench/io";
import { openWorkbench, type WorkbenchHost } from "../workbench/host";
import type { FlowEnvironment } from "../workbench/flows";
import type { WorkbenchStorage } from "../workbench/keeping";
import { openBundle } from "../workbench/open";
import { nodeJq } from "./jq";

/** The layout files tests open, each on the offline board it is for. */
export const FIXTURES = {
  /** TailorKey for RMK: the golden for round-trips and Flows. */
  tailorkey: "src/test/fixtures/glove80-tailorkey-qwerty.toml",
  /** Three layers, no home-row mods, no combos, no Magic layer. */
  plain: "src/test/fixtures/glove80-plain.toml",
  /** MoErgo's default Glove80 layout with its stock Magic layer's lights, the maintenance lock on Z (ADR 0035). */
  "glove80-magic": "src/test/fixtures/glove80-default-rgb.toml",
  /** MoErgo's default Go60 layout with its Magic layer's lights for the Go60's three Bluetooth profiles, as GLIDE4RMK saves it (a mod-tap without a profile on the base layer). */
  "go60-magic": "src/test/fixtures/go60-default-rgb.toml",
  /** MoErgo's Go60 factory layout, as MoErgo JSON: four layers. */
  go60: "src/test/fixtures/go60-factory-default.json",
  /** "Ignition Glove80 Windows", a MoErgo Layout Editor file: its layer-tap `&ltb` has quick tap -1 (ZMK's "off"). */
  "glove80-ignition": "src/test/fixtures/glove80-ignition-windows.json",
  /** "Ignition Go60 Windows", the same on the Go60, with its trackpads: quick tap -1, and Win+. written `LG(PERIOD)`. */
  "go60-ignition": "src/test/fixtures/go60-ignition-windows.json",
} as const;

export type FixtureName = keyof typeof FIXTURES;

/** A layout file, opened on its own offline board with these surfaces. */
export interface TestFixture {
  fixture: FixtureName;
  board?: OfflineBoardOptions;
}

/** What a test opens: a simulated board, a fixture, or a session it made. */
export type TestBoard = BoardSpec | TestFixture | RynkSession;

export interface TestWorkbenchOptions {
  mode: "draft" | "live";
  /** Options for `makeIo` beyond the board's own; a function gets the bundle. */
  io?: Partial<IoOptions> | ((bundle: ConnectedBundle) => Partial<IoOptions>);
  /** What the connect-time read found, changed before the workbench opens. */
  connected?: (bundle: ConnectedBundle) => void;
  /** Where the draft and the layout notes are kept (workbench/keeping.ts); none by default. */
  storage?: WorkbenchStorage;
}

export interface TestWorkbench {
  session: RynkSession;
  bundle: ConnectedBundle;
  io: WorkbenchIo;
  state: () => WorkbenchState;
  dispatch: (action: WorkbenchAction) => void;
  /** Every action dispatched, oldest first. */
  dispatched: WorkbenchAction[];
  /** The workbench itself (workbench/host.ts), as the screens open it. */
  host: WorkbenchHost;
  /** Hears every dispatch, after the state changed (a mounted screen re-renders on it). */
  subscribe: (listener: () => void) => () => void;
  /** What the keyboard can do, as the screens ask it. */
  capabilities: CapabilitySet;
  /** A Flow environment for this board, asking its real capabilities, with the layout's notes as they are now. */
  flows: FlowEnvironment;
  close: () => Promise<void>;
}

export function fixtureText(name: FixtureName): string {
  return readFileSync(FIXTURES[name], "utf8");
}

const isSession = (board: TestBoard): board is RynkSession => "close" in board && "device" in board;
const isFixture = (board: TestBoard): board is TestFixture => "fixture" in board;

async function sessionOf(board: TestBoard): Promise<RynkSession> {
  if (isSession(board)) return board;
  if (isFixture(board)) {
    return openOfflineDocument(fixtureText(board.fixture), board.board).session;
  }
  return mockProvider(board).connect();
}

/** Opens `board` in a workbench; the caller closes it (or use `withTestWorkbench`). */
export async function openTestWorkbench(board: TestBoard, options: TestWorkbenchOptions): Promise<TestWorkbench> {
  const session = await sessionOf(board);
  try {
    const bundle = await openBundle(session);
    options.connected?.(bundle);
    const extra = typeof options.io === "function" ? options.io(bundle) : options.io;
    // The same workbench the screens open; not listening to topics, so
    // a test's own writes to the session do not read the keyboard again behind its back.
    const dispatched: WorkbenchAction[] = [];
    const host = openWorkbench(bundle, { mode: options.mode, io: extra, storage: options.storage, onDispatch: (action) => dispatched.push(action) });
    const dispatch = host.dispatch;
    return {
      session, bundle, io: host.io, state: host.state, dispatch, dispatched, subscribe: host.subscribe, capabilities: host.capabilities, host,
      // As the Flows window builds it: the board with the layout's modules and marked key groups now.
      get flows(): FlowEnvironment {
        return host.flowEnvironment(nodeJq);
      },
      close: () => {
        host.end();
        return session.close();
      },
    };
  } catch (error) {
    await session.close();
    throw error;
  }
}

/** Opens `board`, runs `check` on it and closes it, whatever `check` does. */
export async function withTestWorkbench(
  board: TestBoard,
  options: TestWorkbenchOptions,
  check: (bench: TestWorkbench) => Promise<void>,
): Promise<void> {
  const bench = await openTestWorkbench(board, options);
  try {
    await check(bench);
  } finally {
    await bench.close();
  }
}
