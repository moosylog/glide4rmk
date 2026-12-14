// One open workbench without a screen (todo 70): the state, the reducer, the io
// with Guard, the keyboard's topics (and maintenance mode and the split link,
// read again on them), Live's own send after a pause, the kept draft and
// layout notes through the caller's storage, and the Flow environment (todo 81). The
// screens (ui/Workbench.tsx), the test harness and later WebMCP open this same
// one; a screen only renders its state and calls its io (ADR 0017).

import type { ConnectedBundle, WorkbenchAction, WorkbenchState } from "../model/workbench-state";
import { firmwareFactsOf, resolveCapabilities, type CapabilitySet } from "../capabilities";
import { initialWorkbenchState } from "./initial-state";
import { ioFeaturesFor, makeIo, type IoOptions, type WorkbenchIo } from "./io";
import { makeWorkbenchReducer } from "./reducer";
import { ledNodesOf } from "./apply";
import { liveSendDue } from "./draft/selectors";
import { UNATTENDED } from "./draft/send";
import { keepWorkbench, notesOnOpen, type WorkbenchKeeping, type WorkbenchStorage } from "./keeping";
import { flowEnvironmentOf, type FlowEnvironment } from "./flows";
import type { JqRunner } from "../operations/flows";
import { withLink } from "../model/link-state";

/** How long Live waits after the last change before it sends what waits (ADR 0022). */
export const LIVE_PAUSE_MS = 600;

export interface HostOptions {
  /** Draft (the default) or Live from the start. */
  mode?: "draft" | "live";
  /** Options for `makeIo` beyond the board's own (the judge, its voice, the overwrite question …). */
  io?: Partial<IoOptions>;
  /** Hears each action as it is dispatched, before the listeners (a test's log of them). */
  onDispatch?: (action: WorkbenchAction) => void;
  /** Where the draft and the layout notes are kept for the keyboard (workbench/keeping.ts);
   *  without it nothing is kept, and a layout file still brings its own notes. */
  storage?: WorkbenchStorage;
}

export interface WorkbenchHost {
  bundle: ConnectedBundle;
  io: WorkbenchIo;
  state(): WorkbenchState;
  /** Changes the state; screens dispatch only their own (selection, mode, hover). */
  dispatch(action: WorkbenchAction): void;
  /** Hears every dispatch, after the state changed. */
  subscribe(listener: () => void): () => void;
  /** What the keyboard can do. */
  capabilities: CapabilitySet;
  /** Sends what waits in Live now, as the pause would (the page being hidden). */
  flushLive(): Promise<void>;
  /** Hears the keyboard: its topics (layer, battery, connection, lights,
   *  modifiers), a read of what they could have changed since the connect read,
   *  and its going away; returns how to stop hearing them. Safe to start again. */
  listen(onDisconnect?: () => void): () => void;
  /** The kept draft offered back, and saving what waits now. */
  keeping: WorkbenchKeeping;
  /** What a Flow runs in: this board with the layout's notes as they are now, and `jq`. */
  flowEnvironment(jq: JqRunner): FlowEnvironment;
  /** Stops the pause and the topics, and saves what waits to be kept; the session stays open. */
  end(): void;
}

/** Opens a workbench on a connected (or offline) bundle. */
export function openWorkbench(bundle: ConnectedBundle, options: HostOptions = {}): WorkbenchHost {
  const reducer = makeWorkbenchReducer(bundle.caps.num_cols);
  const initial = initialWorkbenchState(bundle);
  let state: WorkbenchState = options.mode ? withLink(initial, { mode: options.mode }) : initial;
  const listeners = new Set<() => void>();
  let ended = false;
  let pause: ReturnType<typeof setTimeout> | null = null;
  let lastWant = state.want;

  const capabilities = resolveCapabilities(firmwareFactsOf(bundle));
  const offline = bundle.session.kind === "offline";

  const flushLive = async () => {
    if (pause) clearTimeout(pause);
    pause = null;
    if (!ended && !offline && liveSendDue(state)) await io.applyBatch(UNATTENDED);
  };

  // Live: what waits (paint, rules, pointing, anything held back) goes once edits pause.
  const schedule = () => {
    const due = !offline && liveSendDue(state);
    const changed = state.want !== lastWant;
    lastWant = state.want;
    if (!due) {
      if (pause) clearTimeout(pause);
      pause = null;
      return;
    }
    if (pause && !changed) return;
    if (pause) clearTimeout(pause);
    pause = setTimeout(() => void flushLive(), LIVE_PAUSE_MS);
  };

  const dispatch = (action: WorkbenchAction) => {
    state = reducer(state, action);
    options.onDispatch?.(action);
    if (ended) return;
    schedule();
    keeper?.changed();
    for (const listener of [...listeners]) listener();
  };

  const io = makeIo(bundle.session, () => state, dispatch, {
    cols: bundle.caps.num_cols,
    onDisconnect: () => {},
    features: ioFeaturesFor(bundle),
    ledNodes: ledNodesOf(bundle),
    ...options.io,
  });

  // The notes the layout opens with, then what is kept from here on.
  let keeper: ReturnType<typeof keepWorkbench> | null = null;
  const notes = notesOnOpen(bundle, options.storage);
  if (Object.keys(notes).length > 0) dispatch({ type: "notesLoaded", notes });
  keeper = keepWorkbench(bundle, options.storage, () => state);
  const capabilityIds = capabilities.list().map(({ id }) => id as string);

  let listening = false;
  const listen = (onDisconnect?: () => void) => {
    listening = true;
    if (offline) return () => void (listening = false);
    bundle.session.onTopic((event) => {
      if (ended || !listening) return;
      if ("LayerChange" in event) io.refreshLayerState();
      else if ("BatteryStatusChange" in event) dispatch({ type: "reported", part: { kind: "device", device: { battery: event.BatteryStatusChange } } });
      else if ("ConnectionChange" in event) {
        dispatch({ type: "reported", part: { kind: "device", device: { connection: event.ConnectionChange } } });
        void io.refreshDeviceState();
      } else if ("LightingChange" in event) {
        io.refreshLighting();
        void io.refreshDeviceState();
      }
      else if ("LedIndicatorChange" in event) dispatch({ type: "reported", part: { kind: "device", device: { ledIndicator: event.LedIndicatorChange } } });
      else if ("ModifierChange" in event) dispatch({ type: "reported", part: { kind: "device", device: { modifierState: event.ModifierChange } } });
      else if ("SleepState" in event) void io.refreshDeviceState();
    });
    // Subscribed first, then read again what a topic could have changed since the connect read.
    if (capabilities.has("lighting.state")) io.refreshLighting();
    // Old firmware rejects this additive read and keeps the matrix fallback.
    bundle.session.device.modifierState().then(
      (modifiers) => listening && dispatch({ type: "reported", part: { kind: "device", device: { modifierState: modifiers } } }),
      () => {},
    );
    if (onDisconnect) bundle.session.onDisconnect(() => listening && onDisconnect());
    return () => void (listening = false);
  };

  return {
    bundle,
    io,
    state: () => state,
    dispatch,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    capabilities,
    flushLive,
    listen,
    keeping: keeper,
    flowEnvironment: (jq) => flowEnvironmentOf(bundle, capabilityIds, state.notes, jq),
    end() {
      keeper?.flush();
      ended = true;
      if (pause) clearTimeout(pause);
      pause = null;
      listeners.clear();
    },
  };
}
