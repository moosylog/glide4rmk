// The touchpad window, GLIDE's layout: the pad's name with its icon, the rail
// of its default and its layers (LayerRail.tsx) and, for the row chosen, what
// it does (ModeEditor.tsx). There is no Cancel or Apply: each change goes to
// the draft, or to the keyboard in Live, through `io.setPointing`, judged by
// Guard, and Undo takes it back, as every other editor (ADR 0017, 0018).

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { PointingConfig, PointingMode } from "../../model/action-types";
import { layerCountOf } from "../../workbench/wanted";
import {
  POINTING_OVERRIDE_CAPACITY,
  activePointingDevices,
  activePointingOverrides,
  addPointingDevice,
  plainPointingMode,
  offeredPointingKinds,
  otherPointingDevice,
  pointingKindsUsed,
  pointingLayersToAdd,
  pointingModeOn,
  pointingOverrideLayers,
  removePointingOverride,
  setPointingModeOn,
  swapPointingDevices,
} from "../../model/pointing";
import { CloseIcon, SpinnerIcon, WarningIcon } from "../shared/icons";
import { Button } from "../shared/kit";
import { cx } from "../shared/cx";
import { useBusy, useWorkbench } from "../shared/state";
import { useKeyText } from "../shared/useKeyText";
import { LayerRail } from "./LayerRail";
import { ModeEditor } from "./ModeEditor";
import { MouseDrawing } from "../shared/canvas/MouseDrawing";
import { usePadLabel, usePadWords } from "./padWords";
import { useDialogFocus } from "./useDialogFocus";
import { closeTouchpad, useOpenTouchpad } from "./touchpadWindow";

export function TouchpadWindow() {
  const deviceId = useOpenTouchpad();
  useEffect(() => {
    if (deviceId === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeTouchpad();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deviceId]);
  if (deviceId === null) return null;
  const dialog = <TouchpadDialog key={deviceId} deviceId={deviceId} />;
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}

/** The window's frame: the pad's icon, name and summary, its ×, the body. */
/** `tall`: a fixed height, so the choices stay put while the mode changes what is under them. */
function Frame({ label, summary, layer, tall, children }: { label: string; summary?: string; layer?: string; tall?: boolean; children: ReactNode }) {
  const focus = useDialogFocus();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-well/80 p-4 backdrop-blur-md" onPointerDown={closeTouchpad}>
      <div
        {...focus}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-testid="touchpad-window"
        onPointerDown={(event) => event.stopPropagation()}
        className={cx("flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl outline-none border border-line-strong bg-panel shadow-2xl", tall && "h-[46rem]")}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-4 sm:px-6">
          <MouseDrawing selected="left" className="pad-mouse h-6 w-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-title font-bold text-ink">{label}</h2>
            {/* What it does shows below; the sentence is for a screen reader, the layer for everyone. */}
            {summary && (
              <p data-testid="touchpad-summary" className="sr-only">
                {summary}
              </p>
            )}
            {layer && (
              <p aria-hidden="true" className="truncate text-small text-mute">
                {layer}
              </p>
            )}
          </div>
          <button
            type="button"
            data-testid="touchpad-close"
            onClick={closeTouchpad}
            aria-label="Close"
            className="flex size-9 cursor-pointer items-center justify-center rounded-md text-mute hover:bg-hover hover:text-ink"
          >
            <CloseIcon size={14} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** The window with nothing to set: a mouse, warning-marked where something went wrong, why, and the way on. */
function Without({ tone, says, children }: { tone?: "warn"; says: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 p-6 text-center">
      {tone ? <WarningIcon size={32} className="text-warn" /> : <MouseDrawing selected="none" className="pad-mouse h-14 w-10 text-mute" />}
      <p className={cx("max-w-md text-body", tone ? "text-warn" : "text-mute")}>{says}</p>
      {children}
    </div>
  );
}

function TouchpadDialog({ deviceId }: { deviceId: number }) {
  const { bundle, state, io } = useWorkbench();
  const busy = useBusy();
  const keyText = useKeyText();
  const { term, summary } = usePadWords();
  const label = usePadLabel()(deviceId);
  const config = state.want.pointing;
  const layers = config ? pointingOverrideLayers(config, deviceId) : [];
  // The row chosen: the open layer's own when it has one, else the default.
  const [chosen, setChosen] = useState<number | null>(() => (layers.includes(state.view.uiLayer) ? state.view.uiLayer : null));
  const selected = chosen !== null && layers.includes(chosen) ? chosen : null;
  const [error, setError] = useState<string | null>(null);

  // Guard speaks for itself; any other refusal (a Send running) is said here.
  const edit = async (change: (config: PointingConfig) => PointingConfig): Promise<boolean> => {
    if (!config) return false;
    try {
      const result = await io.setPointing(change(config));
      setError(result.ok || result.guarded ? null : result.message);
      return result.ok;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      return false;
    }
  };

  const configured = config !== null && activePointingDevices(config).some((device) => device.device_id === deviceId);
  const mode = config ? pointingModeOn(config, deviceId, selected) : undefined;
  const setMode = (next: PointingMode) => void edit((now) => setPointingModeOn(now, deviceId, selected, next));
  const full = config !== null && activePointingOverrides(config).length >= POINTING_OVERRIDE_CAPACITY;
  const layerName = (layer: number) => keyText.layer(layer);
  const padLabel = usePadLabel();
  const other = config ? otherPointingDevice(config, deviceId) : null;

  let body;
  if (!config) {
    body = busy.pointingError ? (
      <Without tone="warn" says={term("pad.readFailed", { error: busy.pointingError })}>
        <Button variant="outline" disabled={busy.pointingBusy} onClick={() => void io.reloadPointingConfig()}>
          {busy.pointingBusy ? <SpinnerIcon size={13} /> : <span aria-hidden="true">↻</span>} {term("pad.retry")}
        </Button>
      </Without>
    ) : (
      <Without tone="warn" says={term("pad.noConfig")} />
    );
  } else if (!configured || !mode) {
    body = (
      <Without says={term("pad.notSetUp")}>
        <Button variant="primary" onClick={() => void edit((now) => addPointingDevice(now, deviceId))}>
          {term("pad.setUp")}
        </Button>
      </Without>
    );
  } else {
    body = (
      <div className="flex min-h-0 flex-1 max-sm:flex-col max-sm:overflow-y-auto">
        <LayerRail
          rows={[{ layer: null, mode: pointingModeOn(config, deviceId, null)! }, ...layers.map((layer) => ({ layer, mode: pointingModeOn(config, deviceId, layer)! }))]}
          selected={selected}
          addable={pointingLayersToAdd(config, deviceId, layerCountOf(state))}
          noRoom={full && layers.length < layerCountOf(state) ? term("pad.noRoom", { capacity: String(POINTING_OVERRIDE_CAPACITY) }) : null}
          layerName={layerName}
          onSelect={setChosen}
          onAdd={(layer) => void edit((now) => setPointingModeOn(now, deviceId, layer, pointingModeOn(now, deviceId, null)!)).then((ok) => ok && setChosen(layer))}
          onRemove={(layer) => void edit((now) => removePointingOverride(now, layer, deviceId))}
        />
        <div className="min-w-0 p-4 max-sm:shrink-0 sm:flex-1 sm:overflow-y-auto sm:p-6">
          <ModeEditor
            mode={mode}
            offered={offeredPointingKinds(bundle.pointingCapabilities?.mode_flags ?? 0, pointingKindsUsed(config))}
            onChange={setMode}
            onReset={() => setMode(plainPointingMode())}
          />
        </div>
      </div>
    );
  }

  return (
    <Frame label={label} tall={!!mode && configured} layer={mode && selected !== null ? term("pad.onLayerShort", { layer: layerName(selected) }) : undefined} summary={mode ? (selected === null ? summary(mode) : term("pad.layerSummary", { layer: layerName(selected), summary: summary(mode) })) : undefined}>
      {body}
      {configured && other !== null && (
        <div className="flex shrink-0 items-center border-t border-line px-4 py-3 sm:px-6">
          <button
            type="button"
            data-testid="touchpad-swap"
            title={term("pad.swapTitle", { other: padLabel(other) })}
            onClick={() => void edit((now) => swapPointingDevices(now, deviceId, other))}
            className="flex min-h-8 cursor-pointer items-center gap-1.5 text-small font-semibold text-mute hover:text-ink"
          >
            <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 7h12l-3-3M17 17H5l3 3" />
            </svg>
            {term("pad.swap", { other: padLabel(other) })}
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-start gap-2 border-t border-danger/40 bg-danger-dim/20 px-4 py-2 text-small text-danger sm:px-6">
          <WarningIcon size={13} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}
    </Frame>
  );
}
