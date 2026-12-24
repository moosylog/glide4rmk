// What the keyboard is doing now (folded in Properties → Test keys). Read-only: It never writes to the session — it
// renders what the device should currently be showing (composited lighting +
// effective key bindings) from the last-known state, and a layer-stack view
// backed by the firmware's complete active-layer snapshot.

import { useEffect, useMemo } from "react";
import type { ModifierCombination } from "../../model/action-types";
import type { KeyView } from "../../model/keyboard";
import { BoardWell, KeyboardCanvas } from "../shared/KeyboardCanvas";
import type { KeyDecor } from "../shared/KeyboardCanvas";
import { useDevice, useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { cssEmissiveRgb, hsvToRgb } from "../../model/lighting/color";
import { Panel, Row, SectionLabel } from "../shared/kit";
import { cx } from "../shared/cx";
import { compositeScenes, effectiveAction } from "../../model/lighting/compositor";
import { keyActionHoldsShift, liveKeyActionGlyph, reportedShiftState } from "./characters";
import { LockIndicators } from "./LockIndicators";
import { useMatrixPoll } from "../shared/matrix-poll";
import { effectAnim, effectColor } from "../lighting/decor";
import { useTextContext } from "../shared/useKeyText";
import { useTerms } from "../shared/terms";
import { extensionOf, lightingStateOf, outputModeOf, scenePolicyOf } from "../../workbench/wanted";

/** Wire HSV (0–255 each) → CSS color. */
function wireHsvCss(hue: number, saturation: number, value: number): string {
  return cssEmissiveRgb(
    hsvToRgb({ h: (hue / 255) * 360, s: saturation / 255, v: value / 255 }),
  );
}

const MODIFIER_LABELS: Array<[keyof ModifierCombination, string]> = [
  ["left_ctrl", "L Ctrl"],
  ["left_shift", "L Shift"],
  ["left_alt", "L Alt"],
  ["left_gui", "L GUI"],
  ["right_ctrl", "R Ctrl"],
  ["right_shift", "R Shift"],
  ["right_alt", "R Alt"],
  ["right_gui", "R GUI"],
];

function ModifierRow() {
  const device = useDevice();
  const term = useTerms();
  if (!device.modifierState) return null;
  const active = MODIFIER_LABELS.filter(([key]) => device.modifierState?.[key]);
  return (
    <Row label={term("live.modifiers")}>
      <span className="flex flex-wrap justify-end gap-1">
        {active.length === 0
          ? "none"
          : active.map(([, label]) => (
              <span
                key={label}
                className="rounded-full border border-accent-deep/60 bg-accent-dim/30 px-2 py-0.5 text-caption text-accent"
              >
                {label}
              </span>
            ))}
      </span>
    </Row>
  );
}

/** Every layer's authoritative active/default status, ordered by index. */
function LayerStack() {
  const term = useTerms();
  const { bundle, state } = useWorkbench();
  const device = useDevice();
  const numLayers = bundle.caps.num_layers;
  const activeLayers = new Set(device.activeLayers);

  const litLayers = useMemo(() => {
    const set = new Set<number>();
    for (const cell of state.reports.lighting.compiledScenes) set.add(cell.layer);
    for (const cell of state.base.scenes) set.add(cell.layer);
    return set;
  }, [state.reports.lighting.compiledScenes, state.base.scenes]);

  const rows = Array.from({ length: numLayers }, (_, i) => numLayers - 1 - i);

  return (
    <Panel className="p-4">
      <SectionLabel>{term("live.layers")}</SectionLabel>
      <div className="mt-2.5 flex flex-col gap-1">
        {rows.map((i) => {
          const active = activeLayers.has(i);
          const isDefault = i === state.want.defaultLayer;
          const known = device.layerStateComplete || active || isDefault;

          let note: string;
          let title: string | undefined;
          if (active && isDefault) {
            note = "active · default";
            title = "Active and configured as the default layer.";
          } else if (active) {
            note = "active";
            title = "Active and participating in key and lighting resolution.";
          } else if (known) {
            note = "inactive";
            title = "Reported inactive by the firmware.";
          } else {
            note = "unknown";
            title = "Legacy firmware did not report the complete active-layer bitmap.";
          }

          const tone = active
            ? "border-accent bg-accent-dim/30 text-accent"
            : known
              ? "border-line bg-raised text-mute"
              : "border-dashed border-line text-faint";

          return (
            <div
              key={i}
              title={title}
              className={cx(
                "flex items-center gap-2 rounded-lg border px-3 py-1.5 transition-colors duration-120",
                tone,
              )}
            >
              <span className="tnum font-mono text-body">L{i}</span>
              {litLayers.has(i) && (
                <span
                  title="Has compiled or stored scene lighting"
                  className="size-1.5 rounded-full bg-accent/70"
                />
              )}
              <div className="flex-1" />
              <span className="text-caption uppercase tracking-wide">{note}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2.5 text-caption leading-relaxed text-faint">{term("live.layersHint")}</p>
    </Panel>
  );
}

export function LiveMode() {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const device = useDevice();
  const text = useTextContext();
  const capabilities = useCapabilities();
  const cols = bundle.caps.num_cols;
  useEffect(() => {
    void io.refreshDeviceState();
  }, [io]);
  // Only a firmware that cannot report resolved modifiers needs the matrix
  // fallback; on everything else the poll stays off.
  const { pressed: pressedIndices } = useMatrixPoll(device.modifierState === null);
  const lighting = lightingStateOf(state);
  const outputMode = outputModeOf(state);
  const extension = extensionOf(state);
  const outputOn = outputMode?.effective_enabled ?? lighting?.output_enabled ?? false;
  const bg = lighting?.background;
  const bgOn = outputOn && (bg?.enabled ?? false);
  const extensionActive = capabilities.has("lighting.extension");
  const bgColor = bg && bgOn && !extensionActive
    ? wireHsvCss(bg.hue, bg.saturation, bg.value)
    : null;

  const shiftActive = useMemo(
    () => {
      const reported = reportedShiftState(device.modifierState);
      if (reported !== null) return reported;
      return pressedIndices.some((index) =>
        keyActionHoldsShift(
          effectiveAction(state.want.layers, device.activeLayers, state.want.defaultLayer, index),
        ),
      );
    },
    [pressedIndices, device.activeLayers, state.want.defaultLayer, state.want.layers, device.modifierState],
  );

  const scenePolicy = scenePolicyOf(state);
  const lit = useMemo(
    () =>
      compositeScenes(
        state.reports.lighting.compiledScenes,
        state.base.scenes,
        device.activeLayers,
        state.want.defaultLayer,
        state.reports.lighting.compiledPolicy,
        scenePolicy,
        state.reports.lighting.conditionalScenes,
        new Map([[0, device.battery], [1, device.peripheralBattery]]),
        outputMode,
        {
          rules: state.base.runtimeConditionalScenes,
          connection: device.connection,
          indicators: device.ledIndicator,
          effectsEnabled: extension ? extension.state.value !== 0 : null,
          maintenanceMode: device.maintenanceMode,
          splitTransport: device.splitTransport,
        },
      ),
    [
      state.reports.lighting.compiledScenes,
      state.base.scenes,
      device.activeLayers,
      state.want.defaultLayer,
      state.reports.lighting.compiledPolicy,
      scenePolicy,
      state.reports.lighting.conditionalScenes,
      device.battery,
      device.peripheralBattery,
      outputMode,
      state.base.runtimeConditionalScenes,
      device.connection,
      device.ledIndicator,
      device.maintenanceMode,
      device.splitTransport,
      extension,
    ],
  );

  const bindingGlyph = (key: KeyView): KeyDecor["glyph"] => {
    const action = effectiveAction(
      state.want.layers,
      device.activeLayers,
      state.want.defaultLayer,
      key.row * cols + key.col,
    );
    const glyph = liveKeyActionGlyph(action, shiftActive, text);
    if (!glyph.text && key.label) return { text: key.label, dim: true };
    return glyph.text ? { ...glyph, dim: true } : undefined;
  };

  const decorFor = (key: KeyView): KeyDecor => {
    if (key.ledId === undefined) {
      return { glyph: bindingGlyph(key), disabled: true };
    }
    const cell = outputOn ? lit.get(key.ledId) : undefined;
    return {
      fill: cell ? effectColor(cell.effect) : undefined,
      backgroundFill: bgColor ?? undefined,
      fillAnim: cell ? effectAnim(cell.effect) : undefined,
      glyph: bindingGlyph(key),
    };
  };

  const activeLabel = [...new Set([state.want.defaultLayer, ...device.activeLayers])]
    .sort((a, b) => a - b)
    .join(" | ");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-3 px-1">
          <SectionLabel>{term("section.live")}</SectionLabel>
          <span
            className="animate-pop"
            title={`Active layers: ${activeLabel}. Default layer: ${state.want.defaultLayer}.`}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-deep/60 bg-accent-dim/30 px-2 py-0.5 text-caption font-medium text-accent">
              <span className="size-1.5 rounded-full bg-accent" />
              {activeLabel}
            </span>
          </span>
        </div>
        <div className="relative h-72 shrink-0">
          <BoardWell model={bundle.model} className="h-full">
            {bgColor && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-2xl"
                style={{ background: bgColor, opacity: 0.14 }}
              />
            )}
            <KeyboardCanvas
              model={bundle.model}
              interactive={false}
              className="relative h-full w-full"
              decorFor={decorFor}
            />
          </BoardWell>
        </div>
        <p className="px-1 text-small leading-relaxed text-faint">
          {term(!outputOn ? "live.dark" : extensionActive ? "live.moving" : "live.preview")}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        <LayerStack />
        {(device.ledIndicator || device.modifierState) && (
          <Panel className="p-4">
            <div className="flex items-center justify-between gap-2">
              <SectionLabel>{term("live.computer")}</SectionLabel>
              <LockIndicators />
            </div>
            <ModifierRow />
          </Panel>
        )}
      </div>
    </div>
  );
}
