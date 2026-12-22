// The top bar, as in GLIDE: the wordmark (back to the keymap) and the layout's
// name, Open and Save, the screens that open over the keymap, then history,
// batch, live status, display settings and Close.

import { lazy, Suspense, useMemo } from "react";
import type { BatteryStatus } from "../model/device-state";
import { checkLayout, layoutCheckInputOf } from "../workbench/layout-check";
import { useDevice, useWorkbench } from "./state";
import { useSharedDocumentTransfer } from "./transfer-actions";
import { openProperties, usePropertiesTab } from "./properties/store";

const LayoutProperties = lazy(() =>
  import("./properties/LayoutProperties").then((m) => ({ default: m.LayoutProperties })),
);
import { Chip, Button, cx } from "./kit";
import { useCapability } from "./use-capabilities";
import {
  SlidersIcon,
  BatteryGlyph,
  CodeIcon,
  CombinatorIcon,
  DeviceIcon,
  FlowsIcon,
  KeymapIcon,
  MenuIcon,
  PowerIcon,
  RedoIcon,
  ShieldIcon,
  UndoIcon,
  Wordmark,
} from "./icons";
import { openCheckLayout, useCheckLayoutOpen } from "./check/store";
import { openFlows, useFlowsOpen } from "./flows/store";
import { WhatYouWantButton } from "./want/WhatYouWantButton";
import { toggleCodeDock, useCodeDockOpen } from "./keymap/codeDockStore";
import { FileMenus, FileReport } from "./FileMenus";
import { useTerms } from "./terms";
import { layerName } from "./layer-names";
import type { Area, AreaId } from "./areas";
import { ConnectionChip } from "./draft/ConnectionChip";
import { SettingsPanel } from "./SettingsPanel";
import { appShortcut } from "./keyface/modifiers";
import { detectOs } from "./preferences";
import { layerMetadataOf } from "../workbench/wanted";

function BatteryReadout({ battery, split }: { battery: BatteryStatus; split: boolean }) {
  const available = battery !== "Unavailable" ? battery.Available : null;
  const level = available?.level ?? null;
  const charging = available?.charge_state === "Charging";
  return (
    <div
      className="flex items-center gap-2"
      title={
        available
          ? `${split ? "Central half · " : ""}${available.charge_state}${level != null ? ` · ${level}%` : ""}`
          : "Battery status unavailable"
      }
    >
      <BatteryGlyph level={level} charging={charging} />
      <span className="tnum text-body text-mute">
        {level != null ? `${level}%` : available ? "—" : "n/a"}
      </span>
    </div>
  );
}

const AREA_ICON: Record<AreaId, typeof KeymapIcon> = {
  layout: KeymapIcon,
  behaviors: CombinatorIcon,
  device: DeviceIcon,
};

/** The keymap and the screens that open over it. */
function ScreenNav({ areas, current, onArea }: { areas: Area[]; current: AreaId; onArea: (area: Area) => void }) {
  const term = useTerms();
  return (
    <nav aria-label="Screens" className="flex items-center gap-0.5">
      {areas.map((area) => {
        const Icon = AREA_ICON[area.id];
        const active = area.id === current;
        return (
          <button
            key={area.id}
            type="button"
            onClick={() => onArea(area)}
            aria-current={active ? "page" : undefined}
            title={term(area.term)}
            className={cx(
              "flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-body font-semibold transition-all duration-150",
              active ? "bg-raised text-accent" : "text-ink hover:bg-hover",
            )}
          >
            <Icon size={15} />
            <span className="max-xl:hidden">{term(area.term)}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function TopBar({
  areas,
  current,
  onArea,
  onKeymap,
  onDrawer,
}: {
  areas: Area[];
  current: AreaId;
  onArea: (area: Area) => void;
  /** Back to the keymap, the home screen. */
  onKeymap: () => void;
  /** Opens the side panel on a phone; absent where there is no panel. */
  onDrawer?: () => void;
}) {
  const host = detectOs();
  const term = useTerms();
  const { bundle, state, history } = useWorkbench();
  const device = useDevice();
  const offline = bundle.session.kind === "offline";
  const { workspaceName, closeFile } = useSharedDocumentTransfer();
  const split = useCapability("split") !== undefined;
  const propertiesOpen = usePropertiesTab() !== null;
  const activeLabel = [...new Set([state.want.defaultLayer, ...device.activeLayers])]
    .sort((a, b) => a - b)
    .join(" | ");

  return (
    // From sm up the bar wraps onto a second row when it does not fit, so no button is cut off.
    <header className="relative z-40 flex min-h-14 shrink-0 items-center gap-3 border-b border-line bg-bg px-4 max-sm:gap-2 max-sm:px-2 sm:flex-wrap sm:gap-y-2 sm:py-2">
      <div className="flex min-w-0 shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onKeymap}
          title="Back to the keymap"
          className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 -mx-1.5 py-1 transition-colors hover:bg-hover max-sm:hidden"
        >
          <Wordmark size={22} />
          <span className="text-title font-bold uppercase tracking-widest text-ink max-[1679px]:hidden">GLIDE4RMK</span>
        </button>
        {onDrawer && (
          <button
            type="button"
            onClick={onDrawer}
            title={term("sidepanel.title")}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-raised px-2 py-1.5 text-body font-semibold text-ink sm:hidden"
          >
            <MenuIcon size={14} />
            <span className="max-w-[72px] truncate">{layerName(layerMetadataOf(state), state.view.uiLayer)}</span>
          </button>
        )}
        <div className="h-5 w-px shrink-0 bg-line max-sm:hidden" />
        <span className="max-w-[220px] truncate text-body font-semibold text-mute max-sm:hidden" title={workspaceName}>
          {workspaceName}
        </span>
        {/* As in GLIDE: the sliders beside the layout's name open Layout properties. */}
        <PropertiesButton className="max-sm:hidden" />
      </div>
      {propertiesOpen && (
        <Suspense fallback={null}>
          <LayoutProperties />
        </Suspense>
      )}

      {/* On a phone the tools scroll sideways between the layer and the
          keyboard's status, which stay in view; on wider screens this wrapper
          is not there (contents) and the tools sit in the bar as before. */}
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto scroll-fade-x sm:contents">
        <PropertiesButton className="sm:hidden" />
        <FileMenus />
        <div className="h-5 w-px shrink-0 bg-line max-sm:hidden" />
        <ScreenNav areas={areas} current={current} onArea={onArea} />

        <div className="flex-1" />

        {/* As in GLIDE: "What do you want to do?" left of Undo. */}
        <WhatYouWantButton sections={areas.flatMap((area) => area.sections)} />

        <div
          className="flex items-center gap-0.5"
          title={term("history.covers")}
        >
          <Button
            variant="ghost"
            className="px-2"
            disabled={!history.canUndo}
            reason={history.phase !== "idle" ? "Wait for the keyboard to finish saving" : "Nothing to undo"}
            onClick={() => void history.undo()}
            aria-label="Undo"
            title={`Undo ${history.undoLabel ?? "the last edit"} · ${appShortcut("Z", host)}`}
          >
            <UndoIcon size={15} />
          </Button>
          <Button
            variant="ghost"
            className="px-2"
            disabled={!history.canRedo}
            reason={history.phase !== "idle" ? "Wait for the keyboard to finish saving" : "Nothing to redo"}
            onClick={() => void history.redo()}
            aria-label="Redo"
            title={`Redo ${history.redoLabel ?? "the last edit"} · ${appShortcut("Z", host, { shift: true })}${host === "mac" ? "" : ` or ${appShortcut("Y", host)}`}`}
          >
            <RedoIcon size={15} />
          </Button>
        </div>

        <div
          key={activeLabel}
          className="animate-pop max-sm:hidden sm:order-1"
          title={`Active layers: ${activeLabel}. Default layer: ${state.want.defaultLayer}.`}
        >
          <Chip tone="accent" className="tnum">
            <span className="size-1.5 rounded-full bg-accent" />
            {activeLabel}
          </Chip>
        </div>

        <div className="flex shrink-0 items-center gap-3 max-sm:gap-2 sm:order-1 sm:ml-auto">
          {!offline && <BatteryReadout battery={device.battery} split={split} />}
          <div className="h-6 w-px bg-line-soft" />
          <CodeDockButton onKeymap={onKeymap} />
          <SettingsPanel />
          <CheckLayoutButton />
          <FlowsButton />
          {offline && (
            <Button variant="ghost" onClick={() => void closeFile()} title="Close file">
              <PowerIcon size={15} />
              Close
            </Button>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 max-sm:gap-2">
        <div className="h-6 w-px bg-line-soft max-sm:hidden" />
        <ConnectionChip />

        {history.phase !== "idle" && (
          <span className="text-small text-accent" role="status">
            {history.phase === "writing"
              ? "Saving configuration…"
              : history.phase === "undoing"
                ? "Undoing key…"
                : "Redoing key…"}
          </span>
        )}
        {history.error && (
          <span
            className="max-w-48 truncate text-small text-danger"
            role="alert"
            title={history.error}
          >
            {history.error}
          </span>
        )}
      </div>
      {/* Outside the row that scrolls on a phone, which would cut it off. */}
      <FileReport />
    </header>
  );
}

/** The sliders that open Layout properties. */
function PropertiesButton({ className }: { className: string }) {
  const term = useTerms();
  return (
    <button
      type="button"
      onClick={() => openProperties()}
      aria-label={term("properties.title")}
      title="Layout properties: name, keyboard, firmware options and lighting"
      className={cx("-ml-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink hover:bg-hover max-sm:ml-0", className)}
    >
      <SlidersIcon size={16} />
    </button>
  );
}

/** Check my layout: opens one list of what looks wrong, with a count badge. */
function CheckLayoutButton() {
  const { bundle, state } = useWorkbench();
  const { want, notes } = state;
  const open = useCheckLayoutOpen();
  const term = useTerms();
  const { counts } = useMemo(
    () => checkLayout(layoutCheckInputOf({ want, notes }, bundle)),
    [want, notes, bundle],
  );
  const iconTone = counts.error > 0 ? "text-danger" : counts.warning > 0 ? "text-warn" : "text-ok";
  return (
    <button
      type="button"
      data-testid="check-layout-open"
      onClick={() => openCheckLayout()}
      aria-pressed={open}
      aria-label={term("check.title")}
      title={term("check.title")}
      className={cx(
        "flex shrink-0 cursor-pointer items-center gap-x-1.5 rounded-xl border px-2.5 py-1.5 text-body font-semibold text-ink transition-all max-sm:px-2",
        open ? "border-accent bg-raised" : "border-line-strong hover:border-mute hover:bg-hover",
      )}
    >
      <ShieldIcon size={15} className={cx("shrink-0", iconTone)} />
      <span className="max-[1679px]:hidden">{term("check.buttonLabel")}</span>
      {counts.total > 0 && (
        <span
          data-testid="check-layout-count"
          className={cx(
            "tnum rounded-full px-1.5 py-0.5 text-caption font-semibold leading-none",
            counts.error > 0
              ? "bg-danger-dim text-danger"
              : counts.warning > 0
                ? "bg-accent-dim text-warn"
                : "bg-raised text-mute",
          )}
        >
          {counts.total}
        </span>
      )}
    </button>
  );
}

/** Flows, as GLIDE has it: it opens the Flows window (ADR 0025). A marquee feature, not a utility, so a text label,
 *  a border and the icon in the accent colour keep it from getting lost. */
function FlowsButton() {
  const term = useTerms();
  const open = useFlowsOpen();
  return (
    <button
      type="button"
      data-testid="flows-open"
      onClick={() => openFlows()}
      aria-pressed={open}
      title={term("flows.title")}
      className={cx(
        "flex shrink-0 cursor-pointer items-center gap-x-1.5 rounded-xl border px-3 py-1.5 text-body font-semibold text-ink transition-all max-sm:px-2",
        open ? "border-accent bg-raised" : "border-line-strong hover:border-mute hover:bg-hover",
      )}
    >
      <FlowsIcon size={16} className="shrink-0 text-accent" />
      <span className="max-sm:hidden">Flows</span>
    </button>
  );
}

/** Toggles the read-only code dock beside the canvas. */
function CodeDockButton({ onKeymap }: { onKeymap: () => void }) {
  const open = useCodeDockOpen();
  const term = useTerms();
  return (
    <button
      type="button"
      data-testid="code-dock-toggle"
      onClick={() => {
        if (toggleCodeDock()) onKeymap();
      }}
      aria-pressed={open}
      aria-label={term("codeDock.title")}
      title={term("codeDock.toggle")}
      className={cx(
        "flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150",
        open ? "bg-raised text-accent" : "text-mute hover:bg-hover hover:text-ink",
      )}
    >
      <CodeIcon size={17} />
    </button>
  );
}
