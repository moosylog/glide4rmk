// The pointing configuration read again: the keyboard holds it, so the base takes
// it and so does what you want, which drops any pointing draft (ADR 0018, 0085).
// What an import and `io.reloadPointingConfig` both do.

import type { PointingConfig } from "../model/wire";
import { finished } from "../model/busy-state";
import { normalizePointingConfig } from "../model/pointing";
import type { WorkbenchAction, WorkbenchState } from "../model/workbench-state";
import { valueAt, type SyncItem } from "../sync";

const POINTING: SyncItem = { kind: "pointing" };

/** The actions that put a pointing configuration just read into the workbench. */
export function pointingReloaded(state: WorkbenchState, config: PointingConfig): WorkbenchAction[] {
  // A keyboard whose pointing was never read has no part for it to replace.
  const held = valueAt(state.base, POINTING) !== undefined;
  return [
    ...(held ? [{ type: "read" as const, values: [{ item: POINTING, value: normalizePointingConfig(config) }], replaces: [POINTING] }] : []),
    { type: "busy", busy: finished("pointing", null) },
  ];
}
