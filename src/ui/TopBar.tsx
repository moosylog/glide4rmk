// The top bar. On the left what you work with, which never moves: the wordmark
// (back to the keymap), the layout's name and Properties, Open and Save, Undo
// and Redo, "What do you want to do?". On the right, after the open space, the
// connection with Review & send, Settings, Guard, Flows and Close.

import { lazy, Suspense } from "react";
import { useGuardReport } from "./check/useGuardReport";
import { useWorkbench } from "./shared/state";
import { useSharedDocumentTransfer } from "./shared/transfer-actions";
import { openProperties, usePropertiesTab } from "./properties/store";

const LayoutProperties = lazy(() =>
  import("./properties/LayoutProperties").then((m) => ({ default: m.LayoutProperties })),
);
import { Button } from "./shared/kit";
import { cx } from "./shared/cx";
import {
  SlidersIcon,
  CombinatorIcon,
  FlowsIcon,
  KeymapIcon,
  MenuIcon,
  PowerIcon,
  ShieldIcon,
  Wordmark,
} from "./shared/icons";
import { openCheckLayout, useCheckLayoutOpen } from "./check/store";
import { openFlows, useFlowsOpen } from "./flows/store";
import { WhatYouWantButton } from "./want/WhatYouWantButton";
import { FileMenus, FileReport } from "./FileMenus";
import { useTerms } from "./shared/terms";
import { layerName } from "./shared/layer-names";
import type { Area, AreaId } from "./shared/areas";
import { ConnectionChip } from "./draft/ConnectionChip";
import { SettingsPanel } from "./SettingsPanel";
import { RedoButton, UndoButton } from "./HistoryButtons";
import { PhoneTools } from "./PhoneTools";
import { usePhone } from "./shared/use-phone";
import { layerMetadataOf } from "../workbench/wanted";
import { useLightsBoard } from "./lighting/useLightsBoard";

const AREA_ICON: Record<AreaId, typeof KeymapIcon> = {
  layout: KeymapIcon,
  behaviors: CombinatorIcon,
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

/** How wide the layout's name may be, cut off with … past it: what the fullest bar leaves at that width. */
const NAME_WIDTH = {
  file: "max-w-[220px] xl:max-w-[clamp(0px,calc(100vw-1080px),220px)]",
  keyboard: "max-w-[220px] xl:max-w-[clamp(0px,calc(100vw-1150px),220px)] min-[90rem]:max-w-[clamp(0px,calc(100vw-1310px),220px)]",
};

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
  const phone = usePhone();
  const term = useTerms();
  const { bundle, state, history } = useWorkbench();
  const offline = bundle.session.kind === "offline";
  const { workspaceName, closeFile } = useSharedDocumentTransfer();
  const propertiesOpen = usePropertiesTab() !== null;

  return (
    // From sm up the bar wraps onto a second row when it does not fit, so no button is cut off.
    // From xl up it is one row, Review & send and Guard's count included: the layout's name takes a fixed
    // share of the window (NAME_WIDTH), not what happens to be left, so nothing before the open space moves.
    <header className="relative z-40 flex min-h-14 shrink-0 items-center gap-3 xl:max-2xl:gap-2 border-b border-line bg-bg px-4 max-sm:gap-2 max-sm:px-2 sm:flex-wrap sm:gap-y-2 sm:py-2">
      <div className="flex min-w-0 shrink-0 items-center gap-3 xl:max-2xl:gap-2">
        <button
          type="button"
          onClick={onKeymap}
          title="Back to the keymap"
          className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 -mx-1.5 py-1 transition-colors hover:bg-hover max-sm:hidden"
        >
          {/* The app's name where there is room for it, else its icon: never both. */}
          <span className="xl:hidden">
            <Wordmark size={22} />
          </span>
          <span className="text-title font-bold uppercase tracking-widest text-ink max-xl:hidden">GLIDE4RMK</span>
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
        <span
          className={cx("truncate text-body font-semibold text-mute max-sm:hidden", offline ? NAME_WIDTH.file : NAME_WIDTH.keyboard)}
          title={workspaceName}
        >
          {workspaceName}
        </span>
        {/* As in GLIDE: the sliders beside the layout's name open Properties. */}
        <PropertiesButton className="max-sm:hidden" />
      </div>
      {propertiesOpen && (
        <Suspense fallback={null}>
          <LayoutProperties />
        </Suspense>
      )}

      {/* A phone keeps Undo and Save in view and puts the rest in a ⋮ menu. */}
      {phone ? (
        <PhoneTools areas={areas} onArea={onArea} onKeymap={onKeymap} />
      ) : (
        <div className="contents">
          <FileMenus />
          <div className="flex items-center gap-0.5" title={term("history.covers")}>
            <UndoButton />
            <RedoButton />
          </div>
          <WhatYouWantButton sections={areas.flatMap((area) => area.sections)} />
          {areas.length > 0 && (
            <>
              <div className="h-5 w-px shrink-0 bg-line" />
              <ScreenNav areas={areas} current={current} onArea={onArea} />
            </>
          )}
        </div>
      )}

      <div className="flex shrink-0 items-center gap-3 max-sm:gap-2 sm:ml-auto xl:max-2xl:gap-2">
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

        {!phone && (
          <>
            <div className="h-6 w-px bg-line-soft xl:max-2xl:hidden" />
            <SettingsPanel onKeymap={onKeymap} />
            <GuardButton />
            <FlowsButton />
            {offline && (
              <Button variant="ghost" onClick={() => void closeFile()} title="Close file">
                <PowerIcon size={15} />
                Close
              </Button>
            )}
          </>
        )}
      </div>
      {/* Outside the row that scrolls on a phone, which would cut it off. */}
      <FileReport />
    </header>
  );
}

/** The sliders that open Properties. */
function PropertiesButton({ className }: { className: string }) {
  const term = useTerms();
  const { hasLights } = useLightsBoard();
  return (
    <button
      type="button"
      onClick={() => openProperties()}
      aria-label={term("properties.title")}
      title={hasLights ? "Properties: name, keyboard, timings and lighting" : "Properties: name, keyboard and timings"}
      className={cx("-ml-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink hover:bg-hover max-sm:ml-0", className)}
    >
      <SlidersIcon size={16} />
    </button>
  );
}

/** GLIDE4RMK Guard: opens one list of what looks wrong, with a count badge. */
function GuardButton() {
  const open = useCheckLayoutOpen();
  const term = useTerms();
  const { counts } = useGuardReport();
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
      <span className="max-xl:hidden">{term("check.buttonLabel")}</span>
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
