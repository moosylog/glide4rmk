// The reducer's lighting part: the try-out lights (the overlay) and the LEDs
// a zone hover marks. Layer lights and rules are edits like any other (`wantSet`,
// workbench/io-drafts.ts); what the keyboard reports is reduce-reports.ts.

import type { WorkbenchAction, WorkbenchState } from "../model/workbench-state";
import { withLightingRead } from "./draft/base";
import { withLightingReports } from "../model/reports";
import { cellsToRecord } from "./lighting-drafts";
import { withBusy } from "../model/busy-state";
import { tryOutOf, withLink } from "../model/link-state";
import { withView } from "../model/view-state";

const LIGHTING_ACTION_TYPES = ["tryOutSet", "tryOutSent", "tryOutCleared", "tryOutFailed", "hoverLeds"] as const;

export type LightingAction = Extract<WorkbenchAction, { type: (typeof LIGHTING_ACTION_TYPES)[number] }>;

const LIGHTING_ACTIONS = new Set<WorkbenchAction["type"]>(LIGHTING_ACTION_TYPES);

export function isLightingAction(act: WorkbenchAction): act is LightingAction {
  return LIGHTING_ACTIONS.has(act.type);
}

export function reduceLighting(state: WorkbenchState, act: LightingAction): WorkbenchState {
  switch (act.type) {
    case "tryOutSet": {
      const tryOut = { ...tryOutOf(state) };
      for (const led of act.erase) delete tryOut[led];
      for (const cell of act.cells) tryOut[cell.led_id] = cell;
      return withBusy(withLink(state, { tryOut }), { lightingError: null });
    }
    case "tryOutSent":
      return withBusy(withLightingReports(withLightingRead(state, act.state), { overlay: cellsToRecord(act.cells) }), { lightingError: null });
    case "tryOutCleared":
      return withBusy(withLink(withLightingReports(withLightingRead(state, act.state), { overlay: {} }), { tryOut: {} }), { lightingError: null });
    case "tryOutFailed":
      return withBusy(state, { lightingError: act.error });
    case "hoverLeds":
      return withView(state, { hoverLeds: act.leds });
  }
}
