// A session that answers from a transcript (ADR 0091). It takes the requests
// in the order they were made: a request that is not the next one in the
// transcript fails with what was asked and what was expected, so a change that
// reads or writes differently shows up as a failed replay, not a wrong answer.

import { SessionError, type SessionErrorCode } from "./errors";
import { requestArgs, type Transcript, type TranscriptError } from "./transcript";
import { sameValue } from "../model/deep-equal";
import type { RynkSession } from "./types";

export interface Replay {
  session: RynkSession;
  /** How many recorded requests nothing has asked yet. */
  remaining(): number;
}

function failure(error: TranscriptError): Error {
  if (error.code) return new SessionError(error.code as SessionErrorCode, error.message);
  const made = new Error(error.message);
  made.name = error.name;
  return made;
}

export function replaySession(transcript: Transcript): Replay {
  const { calls } = transcript;
  const paths = calls.map((one) => one.call);
  let next = 0;

  const isGroup = (path: string) => paths.some((one) => one.startsWith(`${path}.`));

  const answer = (path: string, args: unknown[]): Promise<unknown> => {
    const asked = requestArgs(args);
    const expected = calls[next];
    if (!expected) return Promise.reject(new Error(`request ${next}: ${path} asked, but the transcript ends after ${calls.length} requests`));
    if (expected.call !== path || !sameValue(expected.args, asked)) {
      return Promise.reject(new Error(`request ${next}: ${path}(${JSON.stringify(asked)}) asked; the transcript has ${expected.call}(${JSON.stringify(expected.args)})`));
    }
    next += 1;
    return expected.error ? Promise.reject(failure(expected.error)) : Promise.resolve(expected.result === undefined ? undefined : structuredClone(expected.result));
  };

  const group = (path: string): object =>
    new Proxy(
      {},
      {
        get(_, key) {
          if (typeof key !== "string") return undefined;
          const here = `${path}.${key}`;
          return isGroup(here) ? group(here) : (...args: unknown[]) => answer(here, args);
        },
      },
    );

  const root: Record<string, unknown> = {
    kind: transcript.kind,
    label: transcript.board,
    onTopic: () => undefined,
    onDisconnect: () => undefined,
    close: () => Promise.resolve(),
  };
  const session = new Proxy(root, {
    get(object, key) {
      if (typeof key !== "string") return undefined;
      if (key in object) return object[key];
      return isGroup(key) ? group(key) : (...args: unknown[]) => answer(key, args);
    },
  }) as unknown as RynkSession;

  return { session, remaining: () => calls.length - next };
}
