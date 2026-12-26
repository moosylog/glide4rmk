// Importing a layout file onto the open layout (ADR 0023, 0079): read the
// file with the board's file tools (its format, the names the keyboard gives
// its effects, a conversion from the other MoErgo board), take what it keeps
// beside the keys (the layout notes, config/layout-notes.ts), and
// commit it through `io.importLayout`, judged by Guard once, one Undo step.
// The top bar's Open and the `import_layout` call both come here; the screen
// keeps its words, its report and its file picker.

import { loadDocumentAdapter, NO_FILE_TOOLS } from "../config/adapters";
import { notesFromFile } from "../config/layout-notes";
import type { ImportedLayout, LayoutImport } from "../config/transfer";
import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import type { WorkbenchIo } from "./io";
import { refused, type ChangeDestination, type Refusal } from "./io-result";

/** What an import runs on: the open workbench. */
export interface ImportContext {
  bundle: ConnectedBundle;
  state(): WorkbenchState;
  io: WorkbenchIo;
}

/** Where an imported file went and what it brought, or why it was refused. */
export type FileImported = { ok: true; went: ChangeDestination; file: LayoutImport; layout: ImportedLayout } | Refusal;

/** The error's own words, as the screen has always reported them. */
const said = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Reads a layout file's text as this board would import it, changing nothing. */
export async function readLayoutFile(
  { bundle, state }: ImportContext,
  text: string,
): Promise<{ ok: true; file: LayoutImport } | Refusal> {
  const tools = bundle.boardProfile?.documents;
  if (!tools) return refused("unsupported", NO_FILE_TOOLS);
  try {
    const codec = await loadDocumentAdapter(tools);
    const catalog = await codec.loadCatalog(bundle.session, state(), bundle.extensionEffectNames, bundle.extensionPaletteNames);
    const format = codec.detectFormat(text);
    if (!tools.formats.includes(format)) return refused("unsupported", NO_FILE_TOOLS);
    return { ok: true, file: codec.readImport({ text, bundle, state: state(), catalog }) };
  } catch (error) {
    return refused("invalid", said(error));
  }
}

/** Imports a layout file's text onto the open layout, as Open does. */
export async function importLayoutFile(context: ImportContext, text: string): Promise<FileImported> {
  const read = await readLayoutFile(context, text);
  if (!read.ok) return read;
  const { io } = context;
  const { file } = read;
  // The file's layout notes come with it; a file for the other board keeps its own.
  const notes = file.converted ? {} : notesFromFile(text, file.format);
  try {
    const { layout, written } = await io.importLayout(file, notes);
    return written.ok ? { ok: true, went: written.went, file, layout } : written;
  } catch (error) {
    return refused("failed", said(error));
  }
}
