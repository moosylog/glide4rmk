// App root: connect flow → workbench. Hardware providers come from the session
// registry; simulated providers are loaded only in an explicitly opted-in build.

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { sessionProviders } from "./session";
import { RECONNECT_DELAYS_MS } from "./session/reconnect";
import { createRecovery, type Recovery } from "./session/recovery";
import type { RynkSession, SessionProvider, SessionTarget } from "./session/types";
import { keepLimits, keptLimits } from "./ui/kept-limits";
import type { ConnectAttempt } from "./ui/ConnectScreen";
import { ConnectScreen } from "./ui/ConnectScreen";
import { SpinnerIcon } from "./ui/shared/icons";
import { ReconnectStatus, type NotReconnected } from "./ui/ReconnectStatus";
import { askOtherKeyboard } from "./ui/other-keyboard";
import { useTerms } from "./ui/shared/terms";
import type { PreparedLayout } from "./ui/shared/transfer-actions";
import type { LayoutText } from "./config/url-import";
import type { SourceError } from "./config/layout-source";
import { useStrayDrops } from "./ui/useStrayDrops";
import { setLink } from "./ui/draft/link";
import type { ConnectedBundle } from "./session/bundle";
import { errorMessage } from "./session/errors";
import { connectErrorWords } from "./ui/shared/connect-error";
import type { MoErgoBoard } from "./model/boards/transfer";

const loadWorkbench = () => import("./ui/Workbench").then((m) => ({ default: m.Workbench }));
const Workbench = lazy(loadWorkbench);
const loadOpenBundle = () => import("./workbench/open").then((m) => m.openBundle);

function WorkbenchLoading() {
  return (
    <div className="flex h-full items-center justify-center bg-bg" role="status" aria-live="polite">
      <div className="flex min-w-64 flex-col items-center rounded-2xl border border-line bg-panel px-8 py-7 shadow-2xl">
        <SpinnerIcon size={24} className="text-accent" />
        <div className="mt-4 text-title font-semibold text-ink">Opening workbench…</div>
      </div>
    </div>
  );
}

const MOCKS_ENABLED = import.meta.env.VITE_ENABLE_MOCKS === "1";

/** The hardware registry, plus the simulated boards when a build opts in.
 *  Those stay behind a dynamic import so a production bundle never carries
 *  them. */
async function loadProviders(): Promise<SessionProvider[]> {
  if (!MOCKS_ENABLED) return sessionProviders();
  const { mockProviders } = await import("./session/mock");
  return [...sessionProviders(), ...mockProviders];
}

export default function App() {
  const term = useTerms();
  useStrayDrops();
  const [providers, setProviders] = useState<SessionProvider[] | null>(null);
  const [attempt, setAttempt] = useState<ConnectAttempt | null>(null);
  const [bundle, setBundle] = useState<ConnectedBundle | null>(null);
  const [connectionId, setConnectionId] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState<{ attempt: number; total: number } | null>(
    null,
  );
  const [failure, setFailure] = useState<NotReconnected | null>(null);
  const bundleRef = useRef<ConnectedBundle | null>(null);
  const providerIndexRef = useRef<number | null>(null);
  const recoveryRef = useRef<Recovery | null>(null);
  const cancelRef = useRef(() => {});

  const stopRecovery = useCallback(() => {
    recoveryRef.current?.stop();
    recoveryRef.current = null;
    setReconnectAttempt(null);
    setFailure(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadProviders().then(
      (list) => {
        if (!cancelled) setProviders(list);
      },
      (err) => {
        if (!cancelled) {
          setProviders([]);
          setNotice(`Failed to load backends: ${errorMessage(err)}`);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const adopt = useCallback((loaded: ConnectedBundle, providerIndex: number | null) => {
    bundleRef.current = loaded;
    providerIndexRef.current = providerIndex;
    setBundle(loaded);
    setLink({ lost: false });
    setConnectionId((id) => id + 1);
    stopRecovery();
    setAttempt(null);
  }, [stopRecovery]);

  const connect = useCallback(
    async (index: number, selectedTargetId?: string) => {
      const provider = providers?.[index];
      if (!provider) return;
      setNotice(null);
      setAttempt({ providerIndex: index, status: "connecting" });
      let session: RynkSession | null = null;
      try {
        let targetId = selectedTargetId;
        if (provider.listTargets && targetId === undefined) {
          const targets: SessionTarget[] = await provider.listTargets();
          if (targets.length > 1) {
            setAttempt({ providerIndex: index, status: "selecting", targets });
            return;
          }
          targetId = targets[0]?.id;
        }
        void loadWorkbench();
        session = await provider.connect(targetId);
        const openBundle = await loadOpenBundle();
        const connected = await openBundle(session);
        keepLimits(connected);
        adopt(connected, index);
      } catch (err) {
        await session?.close().catch(() => {});
        setAttempt({ providerIndex: index, status: "error", message: connectErrorWords(err, term) });
      }
    },
    [adopt, providers, term],
  );

  const close = useCallback(() => {
    stopRecovery();
    bundleRef.current?.session.close().catch(() => {});
    bundleRef.current = null;
    providerIndexRef.current = null;
    setBundle(null);
    setLink({ lost: false });
    setAttempt(null);
  }, [stopRecovery]);

  /** A layout file, downloaded layout, or a new layout on a board, opened on its own board without a keyboard. */
  const loadOffline = useCallback(async (source: LayoutText | MoErgoBoard): Promise<ConnectedBundle> => {
    void loadWorkbench();
    const [{ openOfflineLayout }, { initConfigWasm }, openBundle] = await Promise.all([
      import("./session/offline/document"),
      import("./config/document"),
      loadOpenBundle(),
    ]);
    await initConfigWasm();
    const opened = openOfflineLayout(source, keptLimits);
    try {
      const loaded = await openBundle(opened.session);
      loaded.workspace = opened.workspace;
      return loaded;
    } catch (error) {
      await opened.session.close().catch(() => {});
      throw error;
    }
  }, []);

  const newLayout = useCallback(
    async (board: MoErgoBoard) => {
      setNotice(null);
      setOfflineBusy(true);
      try {
        adopt(await loadOffline(board), null);
      } catch (error) {
        setNotice(`Could not open configuration: ${errorMessage(error)}`);
      } finally {
        setOfflineBusy(false);
      }
    },
    [adopt, loadOffline],
  );

  /** A file or link opened from the start screen; why not, when it cannot be. */
  const openFromStart = useCallback(
    async (layout: LayoutText, signal?: AbortSignal): Promise<SourceError | null> => {
      setNotice(null);
      try {
        const loaded = await loadOffline(layout);
        if (signal?.aborted) await loaded.session.close().catch(() => {});
        else adopt(loaded, null);
        return null;
      } catch (error) {
        const { refusedLayout } = await import("./config/layout-source");
        return refusedLayout(layout, errorMessage(error));
      }
    },
    [adopt, loadOffline],
  );

  /** Open, with a file open and no keyboard: the file is read on its own board,
   *  as from the start menu, so the open file's layers never limit the next
   *  one; it takes the open one's place only when `open` is called. */
  const reopenOffline = useCallback(
    async (layout: LayoutText): Promise<PreparedLayout> => {
      const loaded = await loadOffline(layout);
      return {
        open: async () => {
          const previous = bundleRef.current;
          adopt(loaded, null);
          await previous?.session.close().catch(() => {});
        },
        discard: () => loaded.session.close().catch(() => {}),
      };
    },
    [adopt, loadOffline],
  );

  const unexpectedDisconnect = useCallback(
    (droppedSession: RynkSession) => {
      const current = bundleRef.current;
      const providerIndex = providerIndexRef.current;
      if (!current || current.session !== droppedSession || providerIndex === null || recoveryRef.current)
        return;

      const provider = providers?.[providerIndex];
      if (!provider) return;
      setReconnectAttempt({ attempt: 0, total: RECONNECT_DELAYS_MS.length });
      setNotice(null);

      // The chip's Reconnect. Nothing is awaited: the chooser needs the click.
      const reconnect = () => {
        setFailure(null);
        recovery.reconnect();
      };
      // Keep working without the keyboard: the workbench stays in Draft and
      // offers Reconnect (ADR 0012).
      const stayLost = () => {
        setReconnectAttempt(null);
        setLink({ lost: true, reconnect });
      };
      const notReconnected = (error: string | null) => {
        stayLost();
        setFailure({ error, choose: provider.needsChoice?.() ?? false });
      };
      const recovery = createRecovery(provider, droppedSession, {
        load: async (session) => (await loadOpenBundle())(session),
        onAttempt: (attempt, total) => setReconnectAttempt({ attempt, total }),
        same: (loaded) => loaded.info.serial_number === current.info.serial_number,
        askOther: async (loaded) => {
          stayLost();
          const wanted = await askOtherKeyboard(loaded.info.product_name, term("button.keepEditing"));
          if (wanted) setReconnectAttempt({ attempt: 0, total: RECONNECT_DELAYS_MS.length });
          return wanted;
        },
        onDeclined: () => notReconnected(null),
        onRecovered: (loaded) => {
          keepLimits(loaded);
          adopt(loaded, providerIndex);
        },
        onFailed: (error) => notReconnected(connectErrorWords(error, term)),
      });
      recoveryRef.current = recovery;
      cancelRef.current = () => {
        recovery.cancel();
        stayLost();
      };
      recovery.start();
    },
    [adopt, providers, term],
  );

  if (bundle) {
    return (
      <div className="relative h-full">
        <Suspense fallback={<WorkbenchLoading />}>
          <Workbench
            key={connectionId}
            bundle={bundle}
            onClose={close}
            onOpenFile={reopenOffline}
            onUnexpectedDisconnect={unexpectedDisconnect}
          />
        </Suspense>
        <ReconnectStatus
          attempt={reconnectAttempt}
          failure={failure}
          onCancel={() => cancelRef.current()}
          onDismiss={() => setFailure(null)}
        />
      </div>
    );
  }

  return (
    <ConnectScreen
      providers={providers}
      attempt={attempt}
      notice={notice}
      offlineBusy={offlineBusy}
      onConnect={connect}
      onOpenFile={openFromStart}
      onNewFile={(board) => void newLayout(board)}
    />
  );
}
