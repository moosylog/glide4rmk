// What happens after an unexpected drop (ADR 0110): retry, then wait for the
// keyboard to appear again or for the user to press Reconnect. No screen and no
// transport: the provider says what it can do, the caller loads the session.

import { sessionLog } from "./diagnostics";
import { errorMessage } from "./errors";
import { RECONNECT_DELAYS_MS, retryReconnect, type ReconnectRetryOptions } from "./reconnect";
import type { RynkSession, SessionProvider } from "./types";

export interface RecoveryHooks<T> extends ReconnectRetryOptions {
  /** Reads what the app needs off a reopened session. */
  load(session: RynkSession): Promise<T>;
  onRecovered(value: T): void;
  /** The attempts ran out; the keyboard is still listened for. */
  onFailed(error: unknown): void;
}

export interface Recovery {
  start(): void;
  /** The user's Reconnect. Call it straight from the click: it may open the chooser. */
  reconnect(): void;
  /** Gives up; a session that still arrives is closed, never handed over. */
  stop(): void;
}

export function createRecovery<T>(
  provider: SessionProvider,
  dropped: RynkSession,
  hooks: RecoveryHooks<T>,
): Recovery {
  const delays = hooks.delaysMs ?? RECONNECT_DELAYS_MS;
  let stopped = false;
  let running = false;
  let returned = false;
  let unwatch: (() => void) | undefined;

  const stop = () => {
    stopped = true;
    unwatch?.();
    unwatch = undefined;
  };

  const run = async (open: () => Promise<RynkSession>, delaysMs: readonly number[]) => {
    running = true;
    returned = false;
    try {
      const loaded = await retryReconnect(
        async () => {
          let session: RynkSession | null = null;
          try {
            session = await open();
            return { session, value: await hooks.load(session) };
          } catch (error) {
            sessionLog.event(`reconnect failed: ${errorMessage(error)}`);
            await session?.close().catch(() => {});
            throw error;
          }
        },
        {
          delaysMs,
          wait: hooks.wait,
          onAttempt: (attempt, total) => {
            if (stopped) throw new Error("Reconnect canceled");
            hooks.onAttempt?.(attempt, total);
          },
        },
      );
      if (stopped) {
        await loaded.session.close().catch(() => {});
        return;
      }
      stop();
      hooks.onRecovered(loaded.value);
    } catch (error) {
      if (stopped) return;
      // It came back while the last attempt was failing: one more round.
      if (returned) return void run(() => provider.reconnect(), delays);
      running = false;
      hooks.onFailed(error);
    }
  };

  const retry = () => void run(() => provider.reconnect(), delays);

  return {
    start() {
      running = true;
      unwatch = provider.awaitReturn?.(() => {
        if (running) returned = true;
        else retry();
      });
      void dropped.close().catch(() => {}).then(retry);
    },
    reconnect() {
      if (stopped || running) return;
      // The chooser needs the click: nothing is awaited before connect().
      if (provider.needsChoice?.()) void run(() => provider.connect(), [0]);
      else retry();
    },
    stop,
  };
}
