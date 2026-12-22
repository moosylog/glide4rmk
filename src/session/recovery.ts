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
  /** The user's Cancel: ends the attempts and the listening; Reconnect works
   * again. A session that still arrives is closed, never handed over. */
  cancel(): void;
  /** Cancel for good. */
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
  /** Moves on when a run is canceled, so its late result is told apart. */
  let generation = 0;
  let inFlight: RynkSession | null = null;
  let unwatch: (() => void) | undefined;

  const cancel = () => {
    generation++;
    running = false;
    unwatch?.();
    unwatch = undefined;
    // Ends a load in progress at once.
    void inFlight?.close().catch(() => {});
    inFlight = null;
  };

  const stop = () => {
    stopped = true;
    cancel();
  };

  const run = async (open: () => Promise<RynkSession>, delaysMs: readonly number[]) => {
    const mine = generation;
    const assertWanted = () => {
      if (mine !== generation) throw new Error("Reconnect canceled");
    };
    running = true;
    returned = false;
    try {
      const loaded = await retryReconnect(
        async () => {
          let session: RynkSession | null = null;
          try {
            session = await open();
            assertWanted();
            inFlight = session;
            const value = await hooks.load(session);
            assertWanted();
            return { session, value };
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
            assertWanted();
            hooks.onAttempt?.(attempt, total);
          },
        },
      );
      if (mine !== generation) {
        await loaded.session.close().catch(() => {});
        return;
      }
      inFlight = null;
      stop();
      hooks.onRecovered(loaded.value);
    } catch (error) {
      if (mine !== generation) return;
      inFlight = null;
      // It came back while the last attempt was failing: one more round.
      if (returned) return void run(() => provider.reconnect(), delays);
      running = false;
      hooks.onFailed(error);
    }
  };

  const retry = () => void run(() => provider.reconnect(), delays);
  const listen = () => {
    unwatch ??= provider.awaitReturn?.(() => {
      if (running) returned = true;
      else retry();
    });
  };

  return {
    start() {
      running = true;
      listen();
      const mine = generation;
      void dropped.close().catch(() => {}).then(() => {
        if (mine === generation) retry();
      });
    },
    reconnect() {
      if (stopped || running) return;
      listen();
      // The chooser needs the click: nothing is awaited before connect().
      if (provider.needsChoice?.()) void run(() => provider.connect(), [0]);
      else retry();
    },
    cancel,
    stop,
  };
}
