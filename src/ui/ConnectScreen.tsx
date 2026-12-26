// The start screen (ADR 0134), the same in GLIDE for ZMK: the wordmark and the
// firmware badge over three cards, Connect, Open and New. The first card that
// works carries the accent. Connect is the first way of connecting that works
// here (the registry's order); every other way is under "More ways to connect",
// with those that cannot work in this browser listed with what they need. A
// simulated board keeps its own card.

import { useEffect, useRef, useState } from "react";
import type { SessionProvider, SessionTarget } from "../session/types";
import { UsbIcon, BluetoothIcon, FlaskIcon, ChevronDownIcon, PlusIcon, VideoIcon, WarningIcon } from "./shared/icons";
import { Button } from "./shared/kit";
import { cx } from "./shared/cx";
import { UNAVAILABLE_REASON } from "./shared/session-labels";
import { NEW_LAYOUT_BOARDS } from "../config/document-board";
import { useTerms, type TermId } from "./shared/terms";
import { OpenLayout } from "./OpenLayout";
import { StartCard } from "./StartCard";
import type { SourceError } from "../config/layout-source";
import type { LayoutText } from "../config/url-import";
import type { MoErgoBoard } from "../model/boards/transfer";

const VIDEOS = "https://sites.google.com/view/glidelanding/guides/how-to-videos";

export interface ConnectAttempt {
  providerIndex: number;
  status: "connecting" | "selecting" | "error";
  message?: string;
  targets?: SessionTarget[];
}

function ProviderGlyph({ kind }: { kind: SessionProvider["kind"] }) {
  const Icon = kind === "mock" ? FlaskIcon : kind === "nativeble" || kind === "webbluetooth" ? BluetoothIcon : UsbIcon;
  return <Icon size={20} />;
}

/** What each way of connecting is called here, and what to do for it. */
const WAYS: Partial<Record<SessionProvider["kind"], { name: TermId; hint: TermId }>> = {
  native: { name: "connect.usb", hint: "connect.usbHint" },
  webhid: { name: "connect.usb", hint: "connect.usbHint" },
  webserial: { name: "connect.usbOther", hint: "connect.usbOtherHint" },
  nativeble: { name: "connect.bluetooth", hint: "connect.bluetoothHint" },
  webbluetooth: { name: "connect.bluetooth", hint: "connect.bluetoothHint" },
};

function ProviderCard({
  provider,
  attempt,
  onConnect,
  busy,
  primary = false,
}: {
  /** The Connect keyboard card: named for what it does. */
  primary?: boolean;
  provider: SessionProvider;
  attempt: ConnectAttempt | null;
  onConnect: (targetId?: string) => void;
  /** Something is opening or connecting. */
  busy: boolean;
}) {
  const available = provider.available();
  const connecting = attempt?.status === "connecting";
  const selecting = attempt?.status === "selecting";
  const error = attempt?.status === "error" ? (attempt.message ?? "Connection failed") : null;
  const term = useTerms();
  const way = WAYS[provider.kind];
  const title = primary ? term("connect.keyboard") : way ? term(way.name) : provider.title;
  const inside = (connecting || (selecting && attempt.targets) || error) && (
    <>
      {connecting && <div className="text-body text-accent">Opening session…</div>}
      {selecting && attempt.targets && (
        <div>
          <div className="pb-1.5 text-small text-mute">Choose a keyboard</div>
          <div className="flex flex-col gap-1">
            {attempt.targets.map((target) => (
              <button
                key={target.id}
                type="button"
                onClick={() => onConnect(target.id)}
                className="min-h-11 cursor-pointer rounded-lg border border-line px-2.5 py-2 text-left transition-colors hover:bg-raised"
              >
                <div className="text-body font-medium text-ink">{target.label}</div>
                {target.detail && <div className="text-small text-faint">{target.detail}</div>}
              </button>
            ))}
          </div>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 text-body text-danger">
          <WarningIcon size={14} className="shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
          <Button variant="ghost" className="min-h-11 font-medium text-ink underline" onClick={() => onConnect()}>
            Retry
          </Button>
        </div>
      )}
    </>
  );

  return (
    <StartCard
      icon={<ProviderGlyph kind={provider.kind} />}
      title={
        <>
          {title}
          {provider.kind === "mock" && (
            <span className="rounded-full border border-line px-2 py-px text-caption font-medium uppercase tracking-wider text-faint">
              simulated
            </span>
          )}
        </>
      }
      line={way ? term(way.hint) : provider.description}
      accent={primary}
      disabled={!available || busy}
      dimmed={busy && attempt === null}
      busy={connecting}
      tone={error ? "error" : undefined}
      onClick={() => onConnect()}
    >
      {inside}
    </StartCard>
  );
}

/** Connect keyboard before there is a way to use: still loading, or none works here. */
function NoWayCard({ loading }: { loading: boolean }) {
  const term = useTerms();
  return (
    <StartCard
      icon={<UsbIcon size={20} />}
      title={term("connect.keyboard")}
      line={loading ? "Loading…" : term("connect.unreachable")}
      busy={loading}
      disabled
      dimmed={!loading}
      onClick={() => {}}
    />
  );
}

/** A new layout: the card opens in place to one button for each keyboard. */
function NewCard({ busy, onPick }: { busy: boolean; onPick: (board: MoErgoBoard) => void }) {
  const term = useTerms();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      header.current?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  return (
    <StartCard
      icon={<PlusIcon size={20} />}
      title={term("connect.new")}
      line={term("connect.newHint")}
      expanded={open}
      disabled={busy}
      dimmed={busy}
      buttonRef={header}
      onClick={() => setOpen(!open)}
    >
      {open && (
        // Four rows of two are in sight; more keyboards scroll.
        <div className="grid max-h-[204px] grid-cols-2 gap-2 overflow-y-auto p-0.5">
          {NEW_LAYOUT_BOARDS.map((board) => (
            <Button key={board.id} className="min-h-11" disabled={busy} onClick={() => onPick(board.id)}>
              {board.name}
            </Button>
          ))}
        </div>
      )}
    </StartCard>
  );
}

export function ConnectScreen({
  providers,
  attempt,
  notice,
  offlineBusy,
  onConnect,
  onOpenFile,
  onNewFile,
}: {
  providers: SessionProvider[] | null;
  attempt: ConnectAttempt | null;
  /** Banner text, e.g. after an unexpected disconnect. */
  notice: string | null;
  offlineBusy: boolean;
  onConnect: (index: number, targetId?: string) => void;
  /** Opens a layout without a keyboard; why not, when it cannot be. */
  onOpenFile: (layout: LayoutText, signal?: AbortSignal) => Promise<SourceError | null>;
  /** A new layout for one of the boards whose files open here. */
  onNewFile: (board: MoErgoBoard) => void;
}) {
  // A file or link being opened holds the other ways in.
  const [opening, setOpening] = useState(false);
  const term = useTerms();
  const connecting = attempt?.status === "connecting";
  const busy = connecting || offlineBusy || opening;
  const indexed = (providers ?? []).map((provider, index) => ({ provider, index }));
  const usable = indexed.filter(({ provider }) => provider.available());
  const primary = usable.find(({ provider }) => provider.kind !== "mock");
  const others = usable.filter((entry) => entry !== primary && entry.provider.kind !== "mock");
  const simulated = usable.filter(({ provider }) => provider.kind === "mock");
  // One line for each way that cannot work: none for a cable or radio that works some other way,
  // and the browser's own reason (listed last) over the desktop app's.
  const nameOf = (provider: SessionProvider) => {
    const way = WAYS[provider.kind];
    return way ? term(way.name) : provider.title;
  };
  const works = new Set(usable.map(({ provider }) => nameOf(provider)));
  const unusable = [
    ...new Map(
      indexed.flatMap(({ provider }) => (provider.available() || works.has(nameOf(provider)) ? [] : [[nameOf(provider), provider] as const])),
    ),
  ];
  const [more, setMore] = useState(false);
  // An attempt under "More" keeps it open, so its message is seen.
  const showMore = more || others.some(({ index }) => attempt?.providerIndex === index);
  const card = ({ provider, index }: (typeof indexed)[number], first = false) => (
    <ProviderCard
      key={`${provider.kind}:${provider.title}`}
      provider={provider}
      primary={first}
      attempt={attempt?.providerIndex === index ? attempt : null}
      busy={busy}
      onConnect={(targetId) => onConnect(index, targetId)}
    />
  );
  const cannot = unusable.length > 0 && (
    <ul className="flex flex-col gap-1 px-1 text-small text-faint" aria-label="Not available here">
      {unusable.map(([name, provider]) => (
        <li key={name}>
          {name} {UNAVAILABLE_REASON[provider.kind] ?? "is not available here"}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="relative flex min-h-full flex-col items-center bg-bg px-6 pb-6 pt-8 sm:pt-18">
      {/* A 36 px button in a 44 px target, 16 px from the edges. */}
      <a
        href={VIDEOS}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={term("connect.videos")}
        title={term("connect.videos")}
        className="group absolute right-3 top-3 flex size-11 items-center justify-center"
      >
        <span className="flex size-9 items-center justify-center rounded-xl border border-line-soft bg-panel text-mute group-hover:border-line-strong group-hover:text-ink">
          <VideoIcon size={18} />
        </span>
      </a>

      <div className="flex w-full max-w-md flex-1 animate-fade-up flex-col">
        <div className="mb-12 flex flex-col items-center text-center">
          <h1 className="text-display font-bold leading-none tracking-[-0.02em] text-ink">GLIDE</h1>
          <p className="mt-4 rounded-full bg-accent-fill px-4.5 py-1.5 text-title font-bold text-on-accent">{term("connect.badge")}</p>
        </div>

        {notice && (
          <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-warn/30 bg-panel px-4 py-2.5 text-body text-warn">
            <WarningIcon size={15} />
            {notice}
          </div>
        )}

        <div className="flex flex-col gap-3">
          {primary ? card(primary, true) : <NoWayCard loading={providers === null} />}
          <OpenLayout
            mode="open"
            onLayout={onOpenFile}
            accent={providers !== null && !primary}
            disabled={connecting || offlineBusy}
            onRunning={setOpening}
          />
          <NewCard busy={busy} onPick={onNewFile} />

          {/* With no way that works, the reasons are the point: they are not folded away. */}
          {!primary && cannot}
          {primary && (others.length > 0 || cannot) && (
            <>
              <Button variant="ghost" className="min-h-11 self-center text-small text-mute" aria-expanded={showMore} onClick={() => setMore(!showMore)}>
                {term("connect.more")}
                <ChevronDownIcon size={11} className={cx("transition-transform", showMore && "rotate-180")} />
              </Button>
              {showMore && others.map((entry) => card(entry))}
              {showMore && cannot}
            </>
          )}
          {simulated.map((entry) => card(entry))}
        </div>

        <p className="mt-auto pt-8 text-center text-small text-mute">{term("connect.credit")}</p>
      </div>
    </div>
  );
}
