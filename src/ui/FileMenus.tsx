// Open and Save in the top bar, as in GLIDE. Open reads a layout file (into
// the file being edited, or onto the attached keyboard). Save writes the
// layout in the board's main format at one click; its ▾ lists every format
// and a copy for the board's sibling. The work is the workbench's one
// document transfer; FileReport shows how it went.

import { useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { FORMAT_EXTENSION, FORMAT_LABEL } from "../config/formats";
import { useSharedDocumentTransfer } from "./shared/transfer-actions";
import { TransferReportPanel } from "./shared/TransferReport";
import { UrlImportDialog } from "./UrlImportDialog";
import { useWorkbench } from "./shared/state";
import { RowMenu, type MenuEntry } from "./shared/RowMenu";
import { useTerms } from "./shared/terms";
import { PrintHost } from "./print/PrintHost";
import { printLayer, saveLayerPicture } from "./print/job";
import { useKeyText } from "./shared/useKeyText";
import { cx } from "./shared/cx";
import { ChevronDownIcon, DownloadIcon, FolderIcon, MoreIcon } from "./shared/icons";

const BAR_BUTTON =
  "flex cursor-pointer items-center gap-1.5 py-1.5 text-body font-semibold text-ink transition-all duration-150 hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40";

function BarButton({
  title,
  onClick,
  disabled,
  rounded = "rounded-xl px-3",
  children,
  expanded,
}: {
  title: string;
  onClick: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  rounded?: string;
  children: ReactNode;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onClick}
      className={cx(BAR_BUTTON, rounded)}
    >
      {children}
    </button>
  );
}

/** On a phone: Save stays in view, and one ⋮ menu holds Open, the other ways
 *  to save and the bar's own items (PhoneTools.tsx). */
export interface PhoneMenu {
  items: MenuEntry[];
  onAction: (id: string) => void;
  /** Something in the menu needs a look: a dot on ⋮, and what it is in its name. */
  alert?: { tone: "danger" | "warn"; text: string };
}

export function FileMenus({ phone }: { phone?: PhoneMenu }) {
  const { bundle, history, state } = useWorkbench();
  const term = useTerms();
  const keyText = useKeyText();
  const transfer = useSharedDocumentTransfer();
  const { documentTools, phase, importFile, importSource, exportFile, migrationTarget, previewMigration } =
    transfer;
  const fileInput = useRef<HTMLInputElement>(null);
  const [openMenu, setOpenMenu] = useState<{ x: number; y: number } | null>(null);
  const [saveMenu, setSaveMenu] = useState<{ x: number; y: number } | null>(null);
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [moreMenu, setMoreMenu] = useState<{ x: number; y: number } | null>(null);
  // A keyboard without file tools still needs the phone's ⋮ menu.
  if (!documentTools && !phone) return null;

  const offline = bundle.session.kind === "offline";
  const busy = phase !== null || history.phase !== "idle";
  const formats = documentTools?.formats ?? [];
  const [mainFormat] = formats;
  const openItems: MenuEntry[] = [
    { id: "file", label: term("urlImport.fromFile") },
    { id: "url", label: term("urlImport.fromLink"), hint: term("urlImport.fromLinkHint") },
  ];
  const items: MenuEntry[] = [
    { heading: "Save as" },
    ...formats.map((format) => ({
      id: `format:${format}`,
      label: `${FORMAT_LABEL[format]} (.${FORMAT_EXTENSION[format]})`,
      hint: format === mainFormat ? "What Save writes" : undefined,
    })),
    "-" as const,
    { heading: "This layer" },
    { id: "print", label: "Print…", hint: "Or save it as a PDF" },
    { id: "picture", label: "Save as a picture (PNG)" },
    ...(migrationTarget
      ? (["-", { id: "migrate", label: `For ${migrationTarget}…`, hint: `See what carries over, then save it` }] as MenuEntry[])
      : []),
  ];

  const onOpenItem = (id: string) => {
    if (id === "file") fileInput.current?.click();
    else if (id === "url") setUrlDialogOpen(true);
  };
  const onSaveItem = (id: string) => {
    if (id === "migrate") void previewMigration();
    else if (id === "print") printLayer(state.view.uiLayer, keyText.layer(state.view.uiLayer));
    else if (id === "picture") saveLayerPicture(state.view.uiLayer, keyText.layer(state.view.uiLayer));
    else if (id.startsWith("format:")) {
      const format = formats.find((candidate) => `format:${candidate}` === id);
      if (format) void exportFile(format);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <input
        ref={fileInput}
        type="file"
        accept={formats.map((format) => `.${FORMAT_EXTENSION[format]}`).join(",")}
        className="hidden"
        onChange={importFile}
      />
      {!phone && (
        <div className="flex items-center">
          <BarButton
            title={offline ? "Open a layout file" : (documentTools?.importHint ?? "")}
            disabled={busy}
            rounded="rounded-l-xl pl-3 pr-1"
            onClick={() => fileInput.current?.click()}
          >
            <FolderIcon size={15} />
            <span className="max-sm:hidden">{phase === "importing" ? "Opening…" : offline ? "Open" : "Import"}</span>
          </BarButton>
          <BarButton
            title={term(offline ? "urlImport.moreOpen" : "urlImport.moreImport")}
            disabled={busy}
            expanded={openMenu !== null}
            rounded="rounded-r-xl px-1.5"
            onClick={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              setSaveMenu(null);
              setOpenMenu(openMenu ? null : { x: box.left - 20, y: box.bottom + 8 });
            }}
          >
            <ChevronDownIcon size={12} className="opacity-60" />
          </BarButton>
        </div>
      )}
      {mainFormat && (
        <div className="flex items-center">
          <BarButton
            title={`Save this layout as ${FORMAT_LABEL[mainFormat]} (.${FORMAT_EXTENSION[mainFormat]})`}
            disabled={phase !== null}
            rounded={phone ? "rounded-xl px-2" : "rounded-l-xl pl-3 pr-1"}
            onClick={() => void exportFile(mainFormat)}
          >
            <DownloadIcon size={15} />
            <span className="max-sm:hidden">{phase === "exporting" ? "Saving…" : "Save"}</span>
          </BarButton>
          {!phone && (
            <BarButton
              title="More ways to save"
              disabled={phase !== null}
              expanded={saveMenu !== null}
              rounded="rounded-r-xl px-1.5"
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                setOpenMenu(null);
                setSaveMenu(saveMenu ? null : { x: box.left - 60, y: box.bottom + 8 });
              }}
            >
              <ChevronDownIcon size={12} className="opacity-60" />
            </BarButton>
          )}
        </div>
      )}
      {phone && (
        <BarButton
          title={phone.alert ? `${term("topbar.more")} (${phone.alert.text})` : term("topbar.more")}
          expanded={moreMenu !== null}
          rounded="rounded-xl px-2"
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            setMoreMenu(moreMenu ? null : { x: box.left - 120, y: box.bottom + 8 });
          }}
        >
          <span className="relative">
            <MoreIcon size={15} />
            {phone.alert && (
              <span
                data-testid="phone-menu-dot"
                className={cx("absolute -top-0.5 -right-0.5 size-2 rounded-full", phone.alert.tone === "danger" ? "bg-danger" : "bg-warn")}
                aria-hidden
              />
            )}
          </span>
        </BarButton>
      )}
      {moreMenu && phone && (
        <RowMenu
          x={moreMenu.x}
          y={moreMenu.y}
          width={272}
          label={term("topbar.more")}
          items={[
            ...phone.items,
            "-",
            ...(documentTools
              ? ([{ heading: offline ? "Open" : "Import" }, ...openItems, "-", ...items] as MenuEntry[])
              : []),
          ]}
          onClose={() => setMoreMenu(null)}
          onAction={(id) => {
            if (id === "file" || id === "url") onOpenItem(id);
            else if (id === "print" || id === "picture" || id === "migrate" || id.startsWith("format:")) onSaveItem(id);
            else phone.onAction(id);
          }}
        />
      )}
      {openMenu && (
        <RowMenu
          x={openMenu.x}
          y={openMenu.y}
          width={264}
          label={offline ? "Open" : "Import"}
          items={openItems}
          onClose={() => setOpenMenu(null)}
          onAction={onOpenItem}
        />
      )}
      {saveMenu && (
        <RowMenu
          x={saveMenu.x}
          y={saveMenu.y}
          width={256}
          label="Save"
          items={items}
          onClose={() => setSaveMenu(null)}
          onAction={onSaveItem}
        />
      )}
      {urlDialogOpen && (
        <UrlImportDialog
          mode={offline ? "open" : "import"}
          onClose={() => setUrlDialogOpen(false)}
          onLoaded={(fetched) => void importSource({ name: fetched.name, text: fetched.text })}
        />
      )}
      <PrintHost />
    </div>
  );
}

/** How the last open, import or save went, under the top bar. */
export function FileReport() {
  const { report, dismissReport } = useSharedDocumentTransfer();
  return report && <TransferReportPanel report={report} onDismiss={dismissReport} />;
}
