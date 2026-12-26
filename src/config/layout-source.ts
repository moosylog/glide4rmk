// Where Open's layout comes from: a file the person chose or dropped, or a
// link. Both become `{ name, text }`, or one error with a stable code; the
// words for each code are on the screen's side (ui/shared/terms-open.ts).
// Nothing here changes a layout or a keyboard.

import { documentBoard, WrongBoardError } from "./document-board";
import { decodeSegment, parseLayoutUrl, SUPPORTED_EXT, type LayoutText, type LayoutUrlError, type ResolvedLayoutUrl } from "./url-import";

export type SourceErrorCode =
  | LayoutUrlError
  | "not-found"
  | "denied"
  | "server"
  | "offline"
  | "blocked"
  | "timeout"
  | "too-large"
  | "empty-file"
  | "unreadable"
  | "wrong-board"
  | "not-one-file"
  | "cancelled";

export interface SourceError {
  code: SourceErrorCode;
  /** The file, when known. */
  name?: string;
  /** The server's status, for `server`. */
  status?: number;
  /** The other board, for `wrong-board`. */
  board?: string;
  /** What the file's reader said, for `unreadable`. */
  detail?: string;
}

export type SourceResult = { ok: true; layout: LayoutText } | { ok: false; error: SourceError };

export interface SourceOptions {
  fetch?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export const MAX_LAYOUT_BYTES = 5 * 1024 * 1024;
export const DOWNLOAD_TIMEOUT_MS = 30_000;
const HTML_SNIFF = /^\s*(?:<!--[\s\S]*?-->\s*)*(?:<!doctype\s+html\b|<html\b)/i;
const EXTENSION = /\.[a-z0-9]{1,8}$/i;

const failed = (code: SourceErrorCode, more: Omit<SourceError, "code"> = {}): SourceResult => ({
  ok: false,
  error: { code, ...more },
});

/** The file's type, from its name and content: the same for a file and a link.
 *  A name without an extension (a gist's) is left to the content. */
function checkText(name: string, text: string): SourceResult {
  if (text.trim().length === 0) return failed("empty-file", { name });
  if (HTML_SNIFF.test(text)) return failed("web-page", { name });
  if (text.includes("\0") || (EXTENSION.test(name) && !SUPPORTED_EXT.test(name))) {
    return failed("unsupported-type", { name });
  }
  return { ok: true, layout: { name, text } };
}

async function readFile(file: File): Promise<SourceResult> {
  const { name } = file;
  if (EXTENSION.test(name) && !SUPPORTED_EXT.test(name)) return failed("unsupported-type", { name });
  if (file.size > MAX_LAYOUT_BYTES) return failed("too-large", { name });
  try {
    return checkText(name, await file.text());
  } catch {
    return failed("unreadable", { name });
  }
}

/** The body as text, or null once it passes the limit: the rest is not read. */
async function boundedText(response: Response): Promise<string | null> {
  const reader = response.body?.getReader();
  if (!reader) {
    const bytes = await response.arrayBuffer();
    return bytes.byteLength > MAX_LAYOUT_BYTES ? null : new TextDecoder().decode(bytes);
  }
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_LAYOUT_BYTES) {
      void reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** A gist's link does not name its file; the answer may. */
function refinedName(resolved: ResolvedLayoutUrl, response: Response): string {
  if (SUPPORTED_EXT.test(resolved.name)) return resolved.name;
  const disposition = response.headers.get("content-disposition") ?? "";
  const named = /filename\*?=(?:UTF-8''|"?)([^";\r\n"]+)/i.exec(disposition);
  const candidates = [named?.[1].trim()];
  try {
    candidates.push(new URL(response.url).pathname.split("/").filter(Boolean).pop());
  } catch {
    // A response made in a test has no URL.
  }
  for (const candidate of candidates) {
    if (candidate && SUPPORTED_EXT.test(decodeSegment(candidate))) return decodeSegment(candidate);
  }
  return resolved.name;
}

/** Downloads straight from the link's host, never through anyone else. */
async function download(link: string, options: SourceOptions): Promise<SourceResult> {
  const parsed = parseLayoutUrl(link);
  if (!parsed.ok) return failed(parsed.code, { name: parsed.name });
  const resolved = parsed.value;
  const { name } = resolved;
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DOWNLOAD_TIMEOUT_MS);
  options.signal?.addEventListener("abort", cancel);
  if (options.signal?.aborted) cancel();
  try {
    const response = await (options.fetch ?? fetch)(resolved.fetchUrl, { signal: controller.signal });
    if (!response.ok) {
      controller.abort();
      if (response.status === 404) return failed("not-found", { name });
      if (response.status === 401 || response.status === 403) return failed("denied", { name });
      return failed("server", { name, status: response.status });
    }
    const tooLarge = Number(response.headers.get("content-length")) > MAX_LAYOUT_BYTES;
    const html = /\btext\/html\b/i.test(response.headers.get("content-type") ?? "");
    if (tooLarge || html) {
      controller.abort();
      return failed(tooLarge ? "too-large" : "web-page", { name });
    }
    const text = await boundedText(response);
    if (options.signal?.aborted) return failed("cancelled");
    if (text === null) return failed("too-large", { name });
    return checkText(refinedName(resolved, response), text);
  } catch {
    if (options.signal?.aborted) return failed("cancelled");
    if (timedOut) return failed("timeout", { name });
    // A browser says no more than "failed" for a host that forbids the download.
    return failed(globalThis.navigator?.onLine === false ? "offline" : "blocked", { name });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", cancel);
  }
}

/** A chosen file or a pasted link, read into memory. Never throws. */
export function readLayoutSource(source: File | string, options: SourceOptions = {}): Promise<SourceResult> {
  return typeof source === "string" ? download(source, options) : readFile(source);
}

/** Why a layout that was read cannot be opened: another board's file, or one
 *  the reader refuses. */
export function refusedLayout(layout: LayoutText, detail: string): SourceError {
  try {
    documentBoard(layout.text);
  } catch (error) {
    if (error instanceof WrongBoardError) return { code: "wrong-board", name: layout.name, board: error.board };
  }
  return { code: "unreadable", name: layout.name, detail };
}
