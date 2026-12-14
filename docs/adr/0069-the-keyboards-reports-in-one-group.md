# 0069. The keyboard's reports in one group, changed by one action

**Status:** Accepted

**History:** Accepted; amends 0032. Step S3 of todo 74 (`docs/plans/reviewer-points.md`).

## Context

ADR 0032 grouped the device reports as `state.device` and kept the lighting reports flat beside `base` and `want`: ten fields (`lightingState`, `lightingOutputMode`, `applied`, `compiledScenes`, `conditionalScenes`, `lightingControls`, `lightingExtension`, `lightingExtensionLayers`, `extensionParams`, `compiledScenePolicy`). Nine action kinds carried a report (`topicLayers`, `topicBattery`, `topicConnection`, `topicLedIndicator`, `topicModifier`, `otherHalfChecked`, `deviceStateRefreshed`, `lightingRefresh`, `extensionParamsLoaded`), one per report, so a new report from Rynk was a new state field and a new action kind.

## Decision

- **`state.reports`** (`model/reports.ts`) is `{ lighting: LightingReports; device: DeviceReports }`: everything the keyboard said, never drafted or sent, outside the history. The lighting reports drop their prefix: `state`, `outputMode`, `controls`, `extension`, `extensionLayers`, `params`, `compiledScenes`, `conditionalScenes`, `compiledPolicy` and `overlay` (the overlay the keyboard holds, before `applied`).
- **One action, `reported`, with the part it carries** (`ReportedPart`): `device` (any device reports; only those that differ change the state), `layers` (the layer report, whose default layer is a read of what the keyboard stores), `lighting` (a lighting read) and `params` (one effect's parameters). `workbench/reduce-reports.ts` reduces it. A new device report is a field of `DeviceReports` and needs no action kind.
- **Read through selectors:** `deviceOf`, `lightingReportsOf`, and for a report with a wanted value over it the selectors in `model/wanted.ts` (`lightingStateOf`, `outputModeOf` …), which now take `{ want, reports }`.
- **Tests** give `state.reports.lighting` and `state.reports.device` overrides by field; `testState` merges both.

## Alternatives

- One action per group (`deviceReported`, `lightingReported`): two kinds where one says the same, and the layer report and the parameters would still need their own.
- Keep the lighting field names: the group already says they are lighting.

## Consequences

- `WorkbenchState` goes from 23 fields to 13, its actions from 50 kinds to 42.
- Read-only queries (todo 76) read `reports` whole.

## Kept true by

`src/model/device-state.test.ts`, `src/workbench/workbench.test.ts`
