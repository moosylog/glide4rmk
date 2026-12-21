// A transcript: every request a contract run made of a session, in order, with
// the answer it got (ADR 0091). `recordSession` (./record-session.ts) writes
// one from any session, a real keyboard over USB or Bluetooth included;
// `replaySession` (./replay-session.ts) is a session that answers from it, so
// the contract runs in CI against what a keyboard once said.

import type { SessionKind } from "./types";

/** How a request failed: enough to rebuild an error the session layer classifies the same way. */
export interface TranscriptError {
  name: string;
  message: string;
  /** `SessionError.code`, when the failure had one. */
  code?: string;
}

export interface TranscriptCall {
  /** The method, as its path from the session: `keymap.setKey`, `lighting.scenes.readScenes`. */
  call: string;
  /** What was asked, as JSON (a callback argument is `null`). */
  args: unknown[];
  /** The answer, as JSON; absent when it failed or answered nothing. */
  result?: unknown;
  error?: TranscriptError;
}

export interface Transcript {
  format: 1;
  /** Where the answers came from: a real keyboard, or a simulated board (a drift guard). */
  source: "keyboard" | "simulation";
  /** The board, as its session labelled it. */
  board: string;
  /** The firmware build's label (`device.buildInfo()`); empty where there is none. */
  firmware: string;
  /** What the replayed session reports as `kind`. */
  kind: SessionKind;
  /** Whether the run wrote (and put back what it changed). */
  writes: boolean;
  calls: TranscriptCall[];
}

/** One call per line, so a new transcript differs from the kept one by lines. */
export function writeTranscript(transcript: Transcript): string {
  const { calls, ...header } = transcript;
  const head = JSON.stringify(header).slice(0, -1);
  return `${head},"calls":[\n${calls.map((one) => JSON.stringify(one)).join(",\n")}\n]}\n`;
}

export function readTranscript(text: string): Transcript {
  const found = JSON.parse(text) as Transcript;
  if (found.format !== 1) throw new Error(`a transcript of format ${String(found.format)}; this reads format 1`);
  return found;
}

/** The same request as written to a transcript: JSON, with a callback as `null`. */
export function requestArgs(args: readonly unknown[]): unknown[] {
  return args.map((arg) => (typeof arg === "function" ? null : (JSON.parse(JSON.stringify(arg ?? null)) as unknown)));
}
