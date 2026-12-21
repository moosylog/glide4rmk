// The reducer's reports part: the one `reported` action, with the part the
// keyboard's report carries (model/reports.ts). A report is never drafted and
// no step; where it is a read of something the keyboard stores (the default
// layer, the scenes, the rules, the wake layers, the effect and its
// parameters), the base takes it and what you want follows it where you had
// not changed it (ADR 0018, 0058).

import type { WorkbenchState } from "../model/workbench-state";
import type { DeviceReports } from "../model/device-state";
import { withLightingReports, type LightingRead, type ReportedPart } from "../model/reports";
import { sameValue } from "../model/deep-equal";
import { sameOverlayLights } from "../model/lighting/compare";
import type { KeyboardImage } from "../sync";
import { withLightingRead, withRead } from "./draft/base";
import { cellsToRecord } from "./lighting-drafts";
import { tryOutOf, withLink } from "../model/link-state";

export function reduceReported(state: WorkbenchState, part: ReportedPart): WorkbenchState {
  switch (part.kind) {
    case "device":
      return withDeviceReports(state, part.device);
    case "layers":
      return withDeviceReports(withRead(state, { defaultLayer: part.defaultLayer }), {
        activeLayers: part.activeLayers,
        layerStateComplete: part.complete,
        currentLayer: Math.max(part.defaultLayer, ...part.activeLayers),
      });
    case "lighting":
      return withLightingReadOf(state, part);
    case "state":
      return withLightingRead(state, part.state);
    case "params":
      return withParams(state, part.effect, part.items);
  }
}

/** The device reports that differ from what is kept; the state unchanged when none do. */
function withDeviceReports(state: WorkbenchState, parts: Partial<DeviceReports>): WorkbenchState {
  const kept = state.reports.device;
  const changed = Object.entries(parts).filter(
    ([field, value]) => value !== undefined && !sameValue(kept[field as keyof DeviceReports], value),
  );
  if (changed.length === 0) return state;
  return { ...state, reports: { ...state.reports, device: { ...kept, ...Object.fromEntries(changed) } } };
}

function withLightingReadOf(state: WorkbenchState, read: LightingRead): WorkbenchState {
  const reported = state.reports.lighting;
  const overlay = cellsToRecord(read.overlay);
  const nothingWaits = sameOverlayLights(tryOutOf(state), reported.overlay);
  const counted = withLightingReports(state, {
    outputMode: read.outputMode ?? reported.outputMode,
    extension: read.extension ?? reported.extension,
    extensionLayers: read.extensionLayers ?? reported.extensionLayers,
  });
  const stored = withRead(counted, {
    ...(read.scenes ? { scenes: read.scenes } : {}),
    ...(read.runtimeConditional ? { runtimeConditionalScenes: read.runtimeConditional } : {}),
    ...(read.outputMode ? { wakeLayers: read.outputMode.wake_layers } : {}),
    ...(read.extension ? { extension: read.extension.state } : {}),
    ...(read.extensionLayers ? { extensionOverlay: read.extensionLayers.overlay ?? null } : {}),
  });
  return withLink(withLightingReports(withLightingRead(stored, read.state), { overlay }), {
    tryOut: nothingWaits ? { ...overlay } : tryOutOf(state),
  });
}

function withParams(state: WorkbenchState, effect: number, items: Extract<ReportedPart, { kind: "params" }>["items"]): WorkbenchState {
  const values = items.map((param) => param.value);
  const params = state.reports.lighting.params;
  const known = params[effect];
  const reported = { params: { ...params, [effect]: items } };
  // An effect read for the first time is what the keyboard holds; one read
  // again is a read like any other: drafted values stay.
  if (!known || known.length !== values.length) {
    const effectParams = (image: KeyboardImage) => ({ ...image, effectParams: { ...image.effectParams, [effect]: values } });
    return withLightingReports({ ...state, base: effectParams(state.base), want: effectParams(state.want) }, reported);
  }
  return withLightingReports(withRead(state, { effectParams: { ...state.base.effectParams, [effect]: values } }), reported);
}
