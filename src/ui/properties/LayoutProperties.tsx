// The Properties window, as GLIDE's (ui/layoutProperties.jsx there): one large
// window with its parts as tabs on the left, under Layout (Details, Room,
// Timings, RGB Studio) and, with a keyboard attached, Keyboard (This keyboard,
// Test keys). Each
// part saves the way it does elsewhere (the draft, or the keyboard); opened
// from the sliders by the name.

import { lazy, Suspense, useEffect } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, SpinnerIcon } from "../shared/icons";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { useSharedDocumentTransfer } from "../shared/transfer-actions";
import { DetailsSection } from "./DetailsSection";
import { RoomSection } from "./RoomSection";
import { useTerms } from "../shared/terms";
import { FirmwareOptions } from "./FirmwareOptions";
import { dismissProperties, leaveProperties, usePropertiesTab } from "./store";
import { PropertiesNav } from "./PropertiesNav";
import { ExperimentalTag } from "./ExperimentalTag";
import { propertiesTabsOffered, tabTerm } from "../../workbench/properties-tabs";

const StudioSection = lazy(() =>
  import("./StudioSection").then((m) => ({ default: m.StudioSection })),
);
const ThisKeyboardSection = lazy(() =>
  import("./ThisKeyboardSection").then((m) => ({ default: m.ThisKeyboardSection })),
);
const TestKeysSection = lazy(() =>
  import("./TestKeysSection").then((m) => ({ default: m.TestKeysSection })),
);

function TabLoading() {
  return (
    <div role="status" className="flex min-h-32 items-center justify-center gap-2 text-body text-mute">
      <SpinnerIcon size={16} className="text-accent" />
      <span>Loading…</span>
    </div>
  );
}

export function LayoutProperties() {
  const tab = usePropertiesTab();
  const { bundle } = useWorkbench();
  const capabilities = useCapabilities();
  const { workspaceName } = useSharedDocumentTransfer();
  const offered = propertiesTabsOffered((id) => capabilities.has(id), bundle.session.kind !== "offline");
  const term = useTerms();

  useEffect(() => {
    if (tab === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) dismissProperties();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab]);

  if (tab === null) return null;
  const current = offered.includes(tab) ? tab : offered[0];
  const keyboard = bundle.boardProfile?.name ?? bundle.model.name;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-well/80 backdrop-blur-md sm:p-4"
      onClick={dismissProperties}
    >
      <div
        role="dialog"
        aria-label={term("properties.title")}
        onClick={(event) => event.stopPropagation()}
        className="flex h-dvh w-full flex-col overflow-hidden border-line bg-panel shadow-2xl sm:h-[92dvh] sm:w-[min(96vw,1100px)] sm:rounded-2xl sm:border"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="truncate text-title font-bold text-ink">{term("properties.title")}</h3>
            <div className="truncate text-body text-mute">
              {workspaceName} · {keyboard} · {bundle.session.kind === "offline" ? "a file" : term("rgb.onKeyboard")}
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={() => void leaveProperties(null)} className="shrink-0 cursor-pointer px-2 text-mute hover:text-ink">
            <CloseIcon size={18} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 max-sm:flex-col">
          <PropertiesNav offered={offered} current={current} />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
            <div className="mb-4">
              <h4 className="text-ui font-semibold text-ink">
                {term(tabTerm(current))}
                {current === "studio" && <ExperimentalTag />}
              </h4>
              <p className="mt-0.5 text-body leading-relaxed text-mute">{term(`${tabTerm(current)}.help`)}</p>
              {current === "studio" && <p className="mt-1 text-body leading-relaxed text-warn">{term("studio.expect")}</p>}
            </div>
            <Suspense fallback={<TabLoading />}>
              {current === "details" && <DetailsSection />}
              {current === "room" && <RoomSection />}
              {current === "keyboard" && <ThisKeyboardSection />}
              {current === "testkeys" && <TestKeysSection />}
              {current === "options" && (
                <div className="max-w-xl">
                  <FirmwareOptions />
                </div>
              )}
              {current === "studio" && (
                <div className="max-w-xl">
                  <StudioSection />
                </div>
              )}
            </Suspense>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
