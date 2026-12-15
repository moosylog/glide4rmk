// A board's file tools, by its profile's codec (`documents.codec`, model/boards/).
// They are loaded when a file is opened, saved or shown (todo 77): MoErgo's
// converter is 1.9 MB of WASM the keyboard never needs, so nothing on the
// keyboard's path imports `document.ts` (src/architecture/file-converter.test.ts).

import type { BoardDocumentTools } from "../model/boards/profile";

async function moergo() {
  const [document, transfer, migration] = await Promise.all([import("./document"), import("./transfer"), import("./migration")]);
  await document.initConfigWasm();
  return {
    detectFormat: document.detectFormat,
    loadCatalog: document.loadCatalog,
    snapshotFromState: document.snapshotFromState,
    readImport: transfer.readImport,
    exportDocument: transfer.exportDocument,
    exportChecked: transfer.exportChecked,
    migrationDraft: migration.migrationDraft,
  };
}

export type DocumentAdapter = Awaited<ReturnType<typeof moergo>>;

const ADAPTERS: Record<BoardDocumentTools["codec"], () => Promise<DocumentAdapter>> = { moergo };

/** What a board without file tools, or without this format, answers. */
export const NO_FILE_TOOLS = "No compatible configuration file tools are registered for this board.";

/** The board's file tools, loaded and ready. */
export function loadDocumentAdapter(tools: BoardDocumentTools): Promise<DocumentAdapter> {
  return ADAPTERS[tools.codec]();
}
