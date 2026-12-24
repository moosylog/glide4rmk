// A layout file opened without a keyboard, on the board it is for: a Go60
// file as a Go60, a Glove80 file as a Glove80. Its lights are lowered against
// that board's LEDs. A file for another board opens nothing. (Importing into
// a connected keyboard is `readImport`, which converts to that keyboard.)

import { parseDocument, type ParsedConfig } from "../../config/document";
import { documentBoard } from "../../config/document-board";
import type { MoErgoBoard } from "../../model/boards/transfer";
import type { BoardLimits } from "../../model/boards/limits";
import type { ConnectedBundle } from "../bundle";
import type { RynkSession } from "../types";
import { newLayoutText, offlineCatalog, offlineTopology, openOfflineBoard, type OfflineBoardOptions } from "./board";

export interface OfflineDocument {
  board: MoErgoBoard;
  session: RynkSession;
  /** The file as parsed. */
  parsed: ParsedConfig;
}

/** Opens `text` on its own board. The config wasm must be initialised. */
export function openOfflineDocument(text: string, options?: OfflineBoardOptions, limitsFor?: LimitsFor): OfflineDocument {
  const board = documentBoard(text);
  const limits = options?.limits ?? limitsFor?.(board);
  const parsed = parseDocument(text, offlineCatalog(board), offlineTopology(board));
  return { board, session: openOfflineBoard(board, parsed.snapshot, { ...options, limits }), parsed };
}

/** The limits a keyboard of a board last reported, if the caller kept them. */
export type LimitsFor = (board: MoErgoBoard) => Partial<BoardLimits> | undefined;

/** What the workbench shows as the file it edits: its name, its text and format. */
export type OfflineWorkspace = NonNullable<ConnectedBundle["workspace"]>;

/** A layout file chosen to open, or a new layout on a board: its new-layout
 *  file, opened as Open opens a file and named `untitled-<board>.toml` (ADR 0067).
 *  The document on its board, and the workspace the workbench names it by: what
 *  the start screen's Open and New run (App.tsx). The config wasm must be initialised. */
export function openOfflineLayout(
  source: { name: string; text: string } | MoErgoBoard,
  limitsFor?: LimitsFor,
): OfflineDocument & { workspace: OfflineWorkspace } {
  const file = typeof source === "string" ? { name: `untitled-${source}.toml`, text: newLayoutText(source) } : source;
  const opened = openOfflineDocument(file.text, undefined, limitsFor);
  const limits = limitsFor?.(opened.board) ? "keyboard" : "standard";
  return { ...opened, workspace: { name: file.name, sourceText: file.text, format: opened.parsed.format, limits } };
}
