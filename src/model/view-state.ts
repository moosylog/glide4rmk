// What the screen shows (`state.view`): the section and layer on show, the
// selection and the zone hover. Never drafted, sent or undone; the only part
// of the state a screen dispatches (src/architecture/dispatching.ts).

import type { View, WorkbenchState } from "./workbench-state";

/** The state with these parts of the view changed. */
export function withView(state: WorkbenchState, view: Partial<View>): WorkbenchState {
  return { ...state, view: { ...state.view, ...view } };
}
