// A session that keeps what it is asked and what it answers (ADR 0091). It
// wraps any RynkSession, so the same wrapper records a simulated board in a
// test and a real keyboard by hand (`rynkRecord()`, ui/device/useContractHandle.ts).

import { sameValue } from "../model/deep-equal";
import { runContract, type ContractResult } from "./contract";
import { requestArgs, type Transcript, type TranscriptCall } from "./transcript";
import type { RynkSession } from "./types";

/** Methods that are not requests to the keyboard: nothing to record. */
const NOT_REQUESTS = new Set(["onTopic", "onDisconnect", "close"]);

/** A JSON copy of an answer; an answer JSON cannot hold (a function, a cycle) would replay as something else. */
function asJson(call: string, value: unknown): unknown {
  if (value === undefined) return undefined;
  const copy = JSON.parse(JSON.stringify(value)) as unknown;
  if (!sameValue(copy, value)) throw new Error(`${call} answered a value a transcript cannot keep`);
  return copy;
}

/** The session with every request it is asked pushed to `calls`, in order. */
export function recordSession(session: RynkSession, calls: TranscriptCall[]): RynkSession {
  const wrap = (target: object, path: string): object =>
    new Proxy(target, {
      get(object, key, receiver) {
        const value: unknown = Reflect.get(object, key, receiver);
        if (typeof key !== "string") return value;
        const here = path ? `${path}.${key}` : key;
        if (typeof value === "function") {
          if (!path && NOT_REQUESTS.has(key)) return value.bind(object);
          return async (...args: unknown[]) => {
            const entry: TranscriptCall = { call: here, args: requestArgs(args) };
            calls.push(entry);
            try {
              const result = (await (value as (...rest: unknown[]) => unknown).apply(object, args)) as unknown;
              const kept = asJson(here, result);
              if (kept !== undefined) entry.result = kept;
              return result;
            } catch (error) {
              const failed = error instanceof Error ? error : new Error(String(error));
              const code = (failed as { code?: unknown }).code;
              entry.error = { name: failed.name, message: failed.message, ...(typeof code === "string" ? { code } : {}) };
              throw error;
            }
          };
        }
        return value && typeof value === "object" ? wrap(value, here) : value;
      },
    });
  return wrap(session, "") as RynkSession;
}

export interface RecordedRun {
  results: ContractResult[];
  transcript: Transcript;
}

/** Runs `run` on `session` and keeps every request and answer it made. */
export async function recordRun<T>(
  session: RynkSession,
  run: (recorded: RynkSession) => Promise<T>,
  options: { writes?: boolean; source: Transcript["source"] },
): Promise<{ value: T; transcript: Transcript }> {
  const calls: TranscriptCall[] = [];
  const value = await run(recordSession(session, calls));
  const build = await session.device.buildInfo().catch(() => ({ label: "" }));
  const transcript: Transcript = {
    format: 1,
    source: options.source,
    board: session.label,
    firmware: build.label,
    kind: session.kind,
    writes: options.writes === true,
    calls,
  };
  return { value, transcript };
}

/** Runs the contract on `session` and keeps every request and answer. */
export async function recordContract(session: RynkSession, options: { writes?: boolean; source: Transcript["source"] }): Promise<RecordedRun> {
  const { value, transcript } = await recordRun(session, (recorded) => runContract(recorded, { writes: options.writes }), options);
  return { results: value, transcript };
}
