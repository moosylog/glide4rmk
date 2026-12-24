// Document import/export on the screen (the top bar's Open, Save and name):
// the file picker, the retained source text an export reuses as its template,
// and the phrasing of the result report. Reading a file and committing it is
// the workbench's (`workbench/import-file.ts`), as the `import_layout` call does.
// Without a keyboard there is nothing to import into: Open opens the file in
// place of the open one, as the start menu does (`OpenFile`), so the open
// file's layer count never limits the next file. With a keyboard, its own
// limits stand (config/transfer.ts, layersThatDoNotFit).

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { FORMAT_LABEL } from "../../config/formats";
import type { ConfigFormat, ExtensionCatalog } from "../../config/document";
import type { ImportedLayout, LayoutImport } from "../../config/transfer";
import { fetchLayoutFromUrl, type LayoutText } from "../../config/url-import";
import { loadDocumentAdapter, NO_FILE_TOOLS } from "../../config/adapters";
import { draftEditCount, pointingDraftDirty } from "../../workbench";
import { importLayoutFile } from "../../workbench/import-file";
import { renderSave } from "../../workbench/save-file";
import { downloadSaved } from "./save-download";
import { keptForCrash } from "./crash-kept";
import { useWorkbench } from "./state";
import { useTerms } from "./terms";
import { errorReport } from "./error-report";
import { askConfirm } from "./messages/store";
import type { TransferReport } from "./TransferReport";
import { profileById } from "../../model/boards/profiles";
import type { BoardDocumentTools } from "../../model/boards/profiles";
import { inDraft } from "../../model/link-state";
import { keptMapping } from "./board-mapping";
import { useUnsaved } from "./useUnsaved";
import { moergoBoardOf } from "../../model/boards/transfer";

const boardLabel = (id: string) => profileById(id)?.name ?? id;

/** What an import changed, and what it could not: anything skipped or
 *  approximated is a caveat on an otherwise clean result, so the headline says so. */
function importReport(
  name: string,
  parsed: LayoutImport,
  { changedKeys, applied, skipped }: ImportedLayout,
  target: string,
  drafted: boolean,
): TransferReport {
  const parts = [changedKeys > 0 ? `${changedKeys} key${changedKeys === 1 ? "" : "s"}` : null, ...applied].filter(
    (part) => part !== null,
  );
  const from = boardLabel(parsed.sourceBoard);
  const to = boardLabel(parsed.targetBoard);
  const headline =
    parts.length === 0
      ? parsed.converted
        ? `${name}'s ${from} layout already matches this ${to} on every shared key`
        : `${name} already matches ${target}`
      : `${parsed.converted ? `Transferred ${parts.join(", ")} from ${from} to ${to} using ${name}` : `Imported ${parts.join(", ")} from ${name}`}${drafted ? " into the draft; Send writes it to the keyboard" : ""}`;
  return {
    outcome: skipped.length > 0 || parsed.notes.length > 0 ? "warning" : "ok",
    headline,
    detail: skipped.length > 0 ? `Not applied:\n  ${skipped.join("\n  ")}` : undefined,
    notes: parsed.notes,
  };
}

/** A local file picked by the user or layout text already downloaded from a link. */
export type LayoutSource = File | LayoutText;

/** Opens a file or downloaded layout in place of the open one, on its own board; throws when it cannot. */
export type OpenFile = (source: LayoutSource) => Promise<void>;

async function readSourceText(source: LayoutSource): Promise<string> {
  return typeof source.text === "function" ? source.text() : source.text;
}

export interface DocumentTransfer {
  /** Which direction is running, or null when idle. */
  phase: "importing" | "exporting" | "migrating" | null;
  report: TransferReport | null;
  documentTools: BoardDocumentTools | undefined;
  migrationTarget: string | null;
  previewMigration: () => Promise<void>;
  dismissReport: () => void;
  /** Display name of the workspace; follows the file an offline import opened. */
  workspaceName: string;
  /** Renames it (Properties); a file saved later takes this name. */
  renameWorkspace: (name: string) => void;
  importFile: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  importSource: (source: LayoutSource) => Promise<void>;
  importUrl: (url: string) => Promise<void>;
  exportFile: (format: ConfigFormat) => Promise<void>;
  /** Close: asks first when the file holds changes that are not saved. */
  closeFile: () => Promise<void>;
}

export function useDocumentTransfer(openFile?: OpenFile): DocumentTransfer {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const offline = bundle.session.kind === "offline";
  const documentTools = bundle.boardProfile?.documents;
  const requireDocumentTools = (format?: ConfigFormat) => {
    if (!documentTools || (format && !documentTools.formats.includes(format))) throw new Error(NO_FILE_TOOLS);
    return documentTools;
  };
  /** The board's file tools, loaded when a file needs them. */
  const loadCodec = () => loadDocumentAdapter(requireDocumentTools());
  /** The last document imported, kept verbatim. An export reuses it for the
   *  layer labels the firmware does not store, and — for MoErgo output — as the
   *  template carrying the editor-owned sections Rynk never sees. */
  const imported = useRef<string | null>(bundle.workspace?.sourceText ?? null);
  const [workspaceName, setWorkspaceName] = useState(
    bundle.workspace?.name ?? bundle.model.name,
  );
  const [phase, setPhase] = useState<"importing" | "exporting" | "migrating" | null>(null);
  const [report, setReport] = useState<TransferReport | null>(null);
  const { unsaved, markSaved } = useUnsaved(offline, state, workspaceName);
  // What the crash screen downloads if a later render fails: this layout, as Save would save it.
  useEffect(() => keptForCrash.set({ bundle, state, source: { name: workspaceName, previous: imported.current } }));

  const catalog = async (): Promise<ExtensionCatalog> => {
    const codec = await loadCodec();
    return codec.loadCatalog(
      bundle.session,
      state,
      bundle.extensionEffectNames,
      bundle.extensionPaletteNames,
    );
  };

  const openInstead = async (source: LayoutSource, open: OpenFile) => {
    if (unsaved && !(await askConfirm({
      title: term("file.openAsk", { name: source.name }),
      body: term("file.openReplaces", { name: workspaceName }),
      confirmLabel: term("file.openConfirm"),
    }))) return;
    setPhase("importing");
    setReport(null);
    try {
      await open(source);
    } catch (error) {
      setReport(errorReport(term("file.couldNotOpen", { name: source.name }), error));
    } finally {
      setPhase(null);
    }
  };

  const importSource = async (source: LayoutSource) => {
    if (offline && openFile) {
      await openInstead(source, openFile);
      return;
    }
    try {
      requireDocumentTools();
    } catch (error) {
      setReport(errorReport("Could not import configuration", error));
      return;
    }
    setPhase("importing");
    setReport(null);
    try {
      const text = await readSourceText(source);
      const drafting = inDraft(state);
      const result = await importLayoutFile({ bundle, state: () => state, io }, text);
      if (!result.ok) {
        setReport({ outcome: "error", headline: `Could not import ${source.name}`, detail: result.message });
        return;
      }
      // A document for the other board cannot safely serve as this board's
      // later export template: its matrix and layer grids have a different
      // shape. Same-board imports still retain labels and editor-owned JSON.
      imported.current = result.file.converted ? null : text;
      if (offline && !result.file.converted) setWorkspaceName(source.name);
      setReport(importReport(source.name, result.file, result.layout, offline ? "this workspace" : drafting ? "the draft" : "the keyboard", drafting && !offline));
    } catch (error) {
      setReport(errorReport(`Could not import ${source.name}`, error));
    } finally {
      setPhase(null);
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await importSource(file);
  };

  const importUrl = async (url: string) => {
    if (!(offline && openFile)) {
      try {
        requireDocumentTools();
      } catch (error) {
        setReport(errorReport("Could not import configuration", error));
        return;
      }
    }
    setPhase("importing");
    setReport(null);
    let fetched: LayoutText;
    try {
      fetched = await fetchLayoutFromUrl(url);
    } catch (error) {
      setReport(errorReport("Could not open link", error));
      setPhase(null);
      return;
    }
    setPhase(null);
    await importSource(fetched);
  };

  const migrationTarget = documentTools?.migrationTarget?.name ?? null;

  const previewMigration = async () => {
    setReport(null);
    if (!documentTools?.migrationTarget) {
      setReport({ outcome: "error", headline: "No configuration migration is registered for this board." });
      return;
    }
    if (draftEditCount(state) > 0 || pointingDraftDirty(state)) {
      setReport({ outcome: "error", headline: "Apply or discard staged edits before migrating." });
      return;
    }
    if ((bundle.incompleteReads ?? []).length > 0) {
      setReport({ outcome: "error", headline: "Reconnect before migrating an incomplete device snapshot.",
        detail: bundle.incompleteReads!.join("\n") });
      return;
    }
    setPhase("migrating");
    try {
      const codec = await loadCodec();
      const from = moergoBoardOf(bundle.boardProfile?.id);
      const to = moergoBoardOf(documentTools.migrationTarget.id);
      const own = from && to ? keptMapping(from, to) : null;
      const draft = codec.migrationDraft(codec.snapshotFromState(state), await catalog(), own ?? undefined);
      setReport({
        outcome: draft.notes.length ? "warning" : "ok",
        headline: `Migration draft: ${bundle.boardProfile?.name} → ${boardLabel(draft.target)}`,
        detail: `${own ? "Your own key mapping was used." : "Number and letter rows align. Lower thumb arcs and the shared bottom-row keys transfer."} Review missing bindings and layer access below. Extra destination keys are transparent. Set a Bluetooth name in the downloaded file. Your workspace and keyboard stay unchanged.`,
        notes: draft.notes,
        download: { text: draft.text, filename: `${draft.target}-migrated.toml` },
      });
    } catch (error) {
      setReport(errorReport("Could not prepare migration", error));
    } finally {
      setPhase(null);
    }
  };

  const exportFile = async (format: ConfigFormat) => {
    setPhase("exporting");
    setReport(null);
    try {
      requireDocumentTools(format);
      const file = await renderSave(bundle, state, format, { name: workspaceName, previous: imported.current });
      if (!(await downloadSaved(file, format))) return;
      markSaved({ want: state.want, notes: state.notes, name: workspaceName });
      setReport({
        outcome: "ok",
        headline: offline ? `Downloaded ${FORMAT_LABEL[format]}. ${term("file.nextStep")}` : `Exported ${FORMAT_LABEL[format]}`,
      });
    } catch (error) {
      setReport(errorReport(`Could not export ${FORMAT_LABEL[format]}`, error));
    } finally {
      setPhase(null);
    }
  };

  const closeFile = async () => {
    if (unsaved && !(await askConfirm({
      title: term("file.closeAsk"),
      body: term("file.closeBody", { name: workspaceName }),
      confirmLabel: term("file.closeConfirm"),
      cancelLabel: term("button.keepEditing"),
      danger: true,
    }))) return;
    io.disconnect();
  };

  return {
    closeFile,
    phase,
    report,
    documentTools,
    migrationTarget,
    previewMigration,
    dismissReport: () => setReport(null),
    workspaceName,
    renameWorkspace: setWorkspaceName,
    importFile,
    importSource,
    importUrl,
    exportFile,
  };
}

/** One transfer per workbench, shared by the top bar (the workspace name) and
 *  its Open and Save (the actions and their report). Provided by the workbench. */
export const DocumentTransferContext = createContext<DocumentTransfer | null>(null);

export function useSharedDocumentTransfer(): DocumentTransfer {
  const transfer = useContext(DocumentTransferContext);
  if (!transfer) throw new Error("useSharedDocumentTransfer outside the workbench");
  return transfer;
}
