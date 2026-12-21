// The workbench without a screen (ADR 0017): the state, the reducer that
// changes it and the io that writes it to the keyboard. Screens import these
// from here; the draft (draft/) and the reports (usage, layer-impact) by file.

export type { Mode, LightingTarget, Selection } from "../model/view-types";
export type { SlotKind, SlotValueOf, WorkbenchState, ExtensionParamWrite, WorkbenchAction } from "./state";
export type { ConnectedBundle } from "../session/bundle";
export type { ExtensionParamSet } from "../model/reports";
export { initialWorkbenchState } from "./initial-state";
export { makeWorkbenchReducer } from "./reducer";
export {
  lightingBaseFor,
  lightingDraftFor,
  paramEffects,
} from "./lighting-drafts";
export {
  canTravel,
  hasPendingConfigurationWrite,
  draftEditCount,
  pointingDraftDirty,
} from "./draft/selectors";
export { draftOf, isDrafted, type Draft } from "./draft/base";
export type { History, HistoryStep } from "./draft/history";
export {
  makeIo,
  keepingCurrent,
  ioFeaturesFor,
  NO_IO_FEATURES,
  type IoFeatures,
  type IoOptions,
  type IoWriteResult,
  type ChangeDestination,
  type IoResult,
  type Refusal,
  type RefusalReason,
  type KeyWrite,
  type WorkbenchDispatch,
  type WorkbenchIo,
} from "./io";
export { factsOf, ledNodesOf, passEverything, type Judge } from "./apply";
export { guardOf, type GuardVoice } from "./guard";
export { judgeSend, judgeTravel, judgeValues } from "./guard-io";
export { readBleStatus } from "./ble-status";
export { openWorkbench, LIVE_PAUSE_MS, type HostOptions, type WorkbenchHost } from "./host";
