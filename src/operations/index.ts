// Operations (ADR 0019): named, pure changes from one keyboard image to another.
export type { Operation, OperationFacts, OperationResult } from "./types";
export type { InputOf, OperationInfo, OperationName } from "./catalog";
export { FORMER_NAMES, operationCatalog, OPERATIONS, runOperation } from "./catalog";
export { guardInputOf } from "./guard-input";
export type { KeyPlace, KeySet } from "./keys";
export type { ClipboardBoard, ClipboardPlan, ClipboardTarget } from "./clipboard";
export { boardGrid, clipFits, clipLanding, copyKeys, type KeyLed, pasteStillTargets, planClipboardAction } from "./clipboard";
export type { CopyFacts } from "./clip-layers";
export { copyCombos, copyLayers } from "./clip-layers";
export { freeLayerName } from "./paste-layers";
export type { AnyClip, ClipKind } from "./clips";
export { clipCount, readClip, serializeOf } from "./clips";
export type { TransformChoice } from "./transform";

export type { AnyBehavior, BehaviorPlace, BehaviorValue } from "./behaviors";
export { behaviorUses } from "./behaviors";
export type { BehaviorValues } from "./behavior-slots";
export { KIND_WORD, profileNameProblem, slotsOf, valueOf } from "./behavior-slots";
export type { CopiedBehavior } from "./behavior-text";
export { behaviorsAsText } from "./behavior-text";
export type { Board, DescribedLayer, Description } from "./describe";
export { describe } from "./describe";
export type { ComboSet } from "./combos";
export type { Fix } from "./fixes";
