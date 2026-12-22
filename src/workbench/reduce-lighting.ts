// The reducer's lighting part: the LEDs a zone hover marks. Layer lights and rules are edits like any other (`wantSet`,
// workbench/io-drafts.ts); what the keyboard reports is reduce-reports.ts.

import type { WorkbenchAction, WorkbenchState } from "./state";
import { withView } from "./view-state";

const LIGHTING_ACTION_TYPES = ["hoverLeds"] as const;

export type LightingAction = Extract<WorkbenchAction, { type: (typeof LIGHTING_ACTION_TYPES)[number] }>;

const LIGHTING_ACTIONS = new Set<WorkbenchAction["type"]>(LIGHTING_ACTION_TYPES);

export function isLightingAction(act: WorkbenchAction): act is LightingAction {
  return LIGHTING_ACTIONS.has(act.type);
}

export function reduceLighting(state: WorkbenchState, act: LightingAction): WorkbenchState {
  switch (act.type) {
    case "hoverLeds":
      return withView(state, { hoverLeds: act.leds });
  }
}
