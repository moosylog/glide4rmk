// The reducer's lighting part: the try-out lights (the overlay), layer drafts,
// rules, realtime writes read back. What the keyboard reports is reduce-reports.ts.

import type { WorkbenchAction, WorkbenchState } from "../model/workbench-state";
import { withLightingRead, withRead, withWant } from "./draft/base";
import { withLightingReports } from "../model/reports";
import { cellsToRecord, layerSceneCells, lightingDraftFor, withLayerDraft } from "./lighting-drafts";
import { busyOf, withBusy } from "../model/busy-state";

/** A lighting write the keyboard answered: nothing is being written, nothing failed. */
const DONE = { lightingBusy: false, lightingError: null } as const;

const LIGHTING_ACTION_TYPES = [
  "paint",
  "erase",
  "draftReset",
  "lightingBusy",
  "tryOutSet",
  "tryOutSent",
  "tryOutCleared",
  "tryOutFailed",
  "conditionalDraft",
  "conditionalDraftReset",
  "hoverLeds",
  "lightingStateSet",
  "realtimeStored",
] as const;

export type LightingAction = Extract<WorkbenchAction, { type: (typeof LIGHTING_ACTION_TYPES)[number] }>;

const LIGHTING_ACTIONS = new Set<WorkbenchAction["type"]>(LIGHTING_ACTION_TYPES);

export function isLightingAction(act: WorkbenchAction): act is LightingAction {
  return LIGHTING_ACTIONS.has(act.type);
}

export function reduceLighting(state: WorkbenchState, act: LightingAction): WorkbenchState {
  switch (act.type) {
    case "paint": {
      const draft = { ...lightingDraftFor(state, act.layer) };
      for (const cell of act.cells) draft[cell.led_id] = cell;
      return withBusy(withLayerDraft(state, act.layer, draft), { lightingError: null });
    }
    case "erase": {
      const draft = { ...lightingDraftFor(state, act.layer) };
      for (const id of act.ledIds) delete draft[id];
      return withLayerDraft(state, act.layer, draft);
    }
    case "draftReset":
      return withBusy(withLayerDraft(state, act.layer, layerSceneCells(state.base.scenes, act.layer)), { lightingError: null });
    case "lightingBusy":
      return withBusy(state, { lightingBusy: act.busy, lightingError: act.error === undefined ? busyOf(state).lightingError : act.error });
    case "tryOutSet": {
      const tryOut = { ...state.tryOut };
      for (const led of act.erase) delete tryOut[led];
      for (const cell of act.cells) tryOut[cell.led_id] = cell;
      return withBusy({ ...state, tryOut }, { lightingError: null });
    }
    case "tryOutSent":
      return withBusy(withLightingReports(withLightingRead(state, act.state), { overlay: cellsToRecord(act.cells) }), { lightingError: null });
    case "tryOutCleared":
      return withBusy({ ...withLightingReports(withLightingRead(state, act.state), { overlay: {} }), tryOut: {} }, { lightingError: null });
    case "tryOutFailed":
      return withBusy(state, { lightingError: act.error });
    case "conditionalDraft":
      return withBusy(withWant(state, { ...state.want, runtimeConditionalScenes: act.cells }), { lightingError: null });
    case "conditionalDraftReset":
      return withBusy(withWant(state, { ...state.want, runtimeConditionalScenes: state.base.runtimeConditionalScenes }), { lightingError: null });
    case "hoverLeds":
      return { ...state, hoverLeds: act.leds };
    case "lightingStateSet":
      return withBusy(withLightingRead(state, act.state), DONE);
    case "realtimeStored": {
      const parts = act.parts.effectParams ? { ...act.parts, effectParams: { ...state.base.effectParams, ...act.parts.effectParams } } : act.parts;
      const read = withRead(state, parts);
      return withBusy(act.lighting ? withLightingRead(read, act.lighting) : read, { lightingError: null });
    }
  }
}
