// The workbench as it opens: everything the connect snapshot read, with
// nothing drafted, selected or in flight: what you want is what it holds.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { cellsToRecord } from "./lighting-drafts";
import { emptyHistory } from "./draft/history";
import { noLabels } from "../model/behavior-labels";
import { noDecorations } from "../model/decorations";
import type { LightingReports } from "../model/reports";
import { mutableLighting, type KeyboardImage } from "../sync";

/** The reports that give parts of the image: all but the firmware's own lights and the overlay. */
type Reported = Omit<LightingReports, "controls" | "compiledScenes" | "conditionalScenes" | "compiledPolicy" | "overlay">;

/** The parts of an image the lighting reports hold: the controls, the wake
 *  layers, the effect and its overlay, each read effect's parameter values.
 *  A part is absent where the keyboard has no such report. */
export function reportedParts(reports: Reported): Partial<KeyboardImage> {
  const parts: Partial<KeyboardImage> = { wakeLayers: reports.outputMode?.wake_layers ?? 0 };
  if (reports.state) parts.lightingState = mutableLighting(reports.state);
  if (reports.extension) parts.extension = reports.extension.state;
  if (reports.extensionLayers) parts.extensionOverlay = reports.extensionLayers.overlay ?? null;
  const params = Object.entries(reports.params);
  if (params.length > 0) parts.effectParams = Object.fromEntries(params.map(([effect, items]) => [effect, items.map((item) => item.value)]));
  return parts;
}

/** The lighting reports as the connect snapshot read them; no effect's parameters yet. */
function lightingReportsOfBundle(bundle: ConnectedBundle): LightingReports {
  return {
    state: bundle.lightingState,
    outputMode: bundle.lightingOutputMode,
    controls: bundle.lightingControls,
    extension: bundle.lightingExtension,
    extensionLayers: bundle.lightingExtensionLayers,
    params: {},
    compiledScenes: bundle.compiledScenes,
    conditionalScenes: bundle.conditionalScenes,
    compiledPolicy: bundle.compiledSceneStatus?.policy ?? null,
    overlay: cellsToRecord(bundle.overlay),
  };
}

export function initialWorkbenchState(bundle: ConnectedBundle): WorkbenchState {
  const lighting = lightingReportsOfBundle(bundle);
  const base = bundle.image;
  return {
    base,
    want: base,
    basedOn: [],
    reports: {
      lighting,
      device: {
        battery: bundle.battery,
        peripheralBattery: bundle.peripheralBattery,
        connection: bundle.connection,
        maintenanceMode: bundle.maintenanceMode,
        splitTransport: bundle.splitTransport,
        currentLayer: bundle.currentLayer,
        activeLayers: bundle.activeLayers,
        layerStateComplete: bundle.layerStateComplete,
        ledIndicator: bundle.ledIndicator,
        modifierState: bundle.modifierState,
        otherHalf: null,
      },
    },
    history: emptyHistory(),
    notes: { labels: noLabels(), modules: [], keyGroups: {}, decorations: noDecorations },
    link: {
      mode: bundle.session.kind === "offline" ? "live" : "draft", // a keyboard starts in Draft (ADR 0010)
      busy: {
        batchBusy: false,
        sendProgress: null,
        batchError: null,
        layerBusy: false,
        layerError: null,
        lightingBusy: false,
        lightingError: null,
        pointingBusy: false,
        pointingError: bundle.pointingReadError ?? null,
      },
      tryOut: { ...lighting.overlay },
    },
    view: { mode: "keymap", uiLayer: bundle.currentLayer, selection: null, hoverLeds: null },
  };
}
