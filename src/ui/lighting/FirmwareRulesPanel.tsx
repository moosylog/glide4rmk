// The compiled, read-only half of the lighting story, closed at the bottom of Lights, Status
// (ADR 0068): what keyboard.toml put on the board, grouped by rule, plus the
// output-mode policy it ships with. Nothing here can be changed.

import { useCallback, useMemo } from "react";
import { keyAddressWithLegend } from "../../model/key-address";
import { layerName } from "../shared/layer-names";
import { useDevice, useWorkbench } from "../shared/state";
import { effectColor } from "./decor";
import { firmwareRuleGroups } from "../../model/lighting/firmware-rules";
import { LIVE_VIEW, previewActiveLayers } from "../../model/lighting/preview";
import { layersInMask } from "../../model/lighting/wake-layers";
import { lightingKeyLegend } from "./keyLegend";
import { useTextContext } from "../shared/useKeyText";
import { useTerms } from "../shared/terms";
import { layerMetadataOf, lightingControlsOf, outputModeOf } from "../../workbench/wanted";

export function FirmwareRulesPanel() {
  const { bundle, state } = useWorkbench();
  const device = useDevice();
  const text = useTextContext();
  const term = useTerms();
  const total = state.reports.lighting.compiledScenes.length + state.reports.lighting.conditionalScenes.length;
  const activeLayers = useMemo(
    () => previewActiveLayers(LIVE_VIEW, device.activeLayers, state.want.defaultLayer),
    [device.activeLayers, state.want.defaultLayer],
  );
  const batteries = useMemo(
    () => new Map([[0, device.battery], [1, device.peripheralBattery]]),
    [device.battery, device.peripheralBattery],
  );
  const labels = useMemo(() => {
    const result = new Map<number, string>();
    for (const key of bundle.model.keys) {
      if (key.ledId !== undefined) {
        const label = lightingKeyLegend(
          text, key, state.want.layers, bundle.caps.num_cols,
          LIVE_VIEW, device.activeLayers, state.want.defaultLayer,
        );
        result.set(key.ledId, keyAddressWithLegend({ ...key, label }));
      }
    }
    return result;
  }, [bundle.model, bundle.caps.num_cols, state.want.layers, device.activeLayers, state.want.defaultLayer, text]);
  const metadata = layerMetadataOf(state);
  const nameOf = useCallback((layer: number) => layerName(metadata, layer), [metadata]);
  const groups = useMemo(
    () =>
      firmwareRuleGroups(
        state.reports.lighting.compiledScenes,
        state.reports.lighting.conditionalScenes,
        { activeLayers, batteries, outputMode: state.reports.lighting.outputMode?.mode },
        nameOf,
      ),
    [
      activeLayers,
      batteries,
      state.reports.lighting.compiledScenes,
      state.reports.lighting.conditionalScenes,
      state.reports.lighting.outputMode,
      nameOf,
    ],
  );

  const activeCount = groups.reduce(
    (count, group) => count + (group.active ? group.leds.length : 0),
    0,
  );

  const outputMode = state.reports.lighting.outputMode;
  if (total === 0 && outputMode === null) return null;
  const { output_toggle_user_action: toggleAction } = state.reports.lighting.controls;
  const wakeLayers = outputModeOf(state)?.wake_layers ?? lightingControlsOf(state).wake_layers;
  const wakeLayerList = layersInMask(wakeLayers, bundle.caps.num_layers);
  return (
    <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-built-in>
      <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.builtIn")}</summary>
      <p className="mt-1 text-small leading-relaxed text-faint">{term("rgb.builtInLine", { total, active: activeCount })}</p>
      {(toggleAction !== undefined || wakeLayerList.length > 0) && (
        <p className="mt-1 text-small leading-relaxed text-mute">
          {toggleAction !== undefined && `User${toggleAction} toggles all lighting`}
          {toggleAction !== undefined && wakeLayerList.length > 0 && " · "}
          {wakeLayerList.length > 0 &&
            `${wakeLayerList.map(nameOf).join(", ")} ${
              wakeLayerList.length === 1 ? "wakes" : "wake"
            } lighting and presents status`}
        </p>
      )}
      {outputMode !== null && (
        <p className="mt-1 text-small leading-relaxed text-mute">
          {outputMode.cycle_user_action !== undefined &&
            `User${outputMode.cycle_user_action} cycles always on → always off → plugged-in only · `}
          Current: {outputMode.mode === "AlwaysOn"
            ? "always on"
            : outputMode.mode === "AlwaysOff"
              ? "always off"
              : "plugged-in only"}
          {` · ${outputMode.effective_enabled ? "lights on" : "lights off"}`}
          {` · ${outputMode.powered ? "USB powered" : "on battery"}`}
          {outputMode.powered_only_scope === "Local" && " · power evaluated per half"}
        </p>
      )}
      {groups.length > 0 && (
        <details className="mt-2 rounded-lg border border-line-soft bg-well px-3 py-2">
          <summary className="cursor-pointer text-body font-medium text-mute">
            {term("rgb.builtInGroups", { count: groups.length })}
          </summary>
          <div className="mt-2 flex flex-col gap-2">
            {groups.map((group) => {
              const names = group.leds.map((id) => labels.get(id) ?? `LED ${id}`).join(", ");
              return (
                <div key={group.id} className="flex items-start gap-2 text-small">
                  <span
                    className="mt-1 size-2 shrink-0 rounded-full"
                    style={{ background: effectColor(group.effect) }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-mute">{group.description}</span>
                      <span className={group.active ? "text-ok" : "text-faint"}>
                        {group.active ? "active" : "inactive"}
                      </span>
                    </div>
                    <div className="truncate text-faint" title={names}>
                      {names}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </details>
  );
}
