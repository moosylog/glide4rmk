// The one place that says where the work goes, in the top bar:
// - which keyboard is connected and how (a green dot), or that this is a file;
// - Draft or Live, switched from the chip's menu;
// - in Draft, how many changes are not on the keyboard yet, with Review & send
//   (where Discard all is), or "Up to date"; while sending, how many are left; in Live the
//   same once a send left changes behind;
// - a draft kept from an earlier visit, to restore or forget;

import { useState } from "react";
import { createPortal } from "react-dom";
import { useDevice, useWorkbench } from "../shared/state";
import { useCapability } from "../shared/use-capabilities";
import { sessionKindLabel } from "../shared/session-labels";
import { cx } from "../shared/cx";
import { BatteryGlyph, ChevronDownIcon, SpinnerIcon } from "../shared/icons";
import { useEarlierDraft, useRestoreEarlier } from "./earlier";
import { OtherHalfPill } from "./OtherHalfPill";
import { ReviewWindow } from "./ReviewWindow";
import { useDraft } from "./useDraft";
import { useLink } from "./link";
import { useTerms, type TermId } from "../shared/terms";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const MODES: Array<{ live: boolean; term: TermId; text: string }> = [
  { live: false, term: "send.draft", text: "Changes stay here until you send them. Best for several changes at once." },
  { live: true, term: "send.live", text: "Each change goes to the keyboard as you make it." },
];

function BatteryReadout() {
  const term = useTerms();
  const { battery } = useDevice();
  const split = useCapability("split") !== undefined;
  const available = battery !== "Unavailable" ? battery.Available : null;
  const level = available?.level ?? null;
  return (
    <div
      className="mt-1 flex items-center gap-2 text-small text-mute"
      title={available ? `${split ? "Central half · " : ""}${available.charge_state}` : "Battery status unavailable"}
    >
      <BatteryGlyph level={level} charging={available?.charge_state === "Charging"} />
      {term("device.battery")} <span className="tnum">{level != null ? `${level}%` : available ? "—" : "n/a"}</span>
    </div>
  );
}

function ModeMenu({ at, onClose }: { at: DOMRect; onClose: () => void }) {
  const { bundle, io } = useWorkbench();
  const draft = useDraft();
  const term = useTerms();
  return createPortal(
    <>
      <div className="fixed inset-0 z-50" onPointerDown={onClose} aria-hidden />
      <div
        role="dialog"
        aria-label={term("device.connection")}
        // Under the chip, kept inside the window (w-80 is 320 px).
        style={{ top: at.bottom + 6, left: Math.max(8, Math.min(at.left, window.innerWidth - 328)) }}
        className="fixed z-50 flex w-80 flex-col gap-3 rounded-xl border border-line-strong bg-panel p-4 shadow-2xl"
      >
        <div>
          <div className="text-ui font-semibold text-ink">Connected to {bundle.info.product_name || "the keyboard"}</div>
          <div className="text-small text-mute">{sessionKindLabel(bundle.session.kind, term)}</div>
          <BatteryReadout />
        </div>
        <div role="radiogroup" aria-label="When changes go to the keyboard" className="flex flex-col gap-2">
          {MODES.map((mode) => {
            const chosen = draft.live === mode.live;
            const blocked = mode.live && !chosen && draft.size > 0;
            return (
              <button
                key={mode.term}
                type="button"
                role="radio"
                aria-checked={chosen}
                disabled={blocked}
                title={blocked ? `Send or discard the ${plural(draft.size, "change")} first` : undefined}
                onClick={() => void draft.setLive(mode.live).then(onClose)}
                className={cx(
                  "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  chosen ? "border-accent bg-accent-dim" : "border-line-strong hover:border-mute",
                )}
              >
                <span className={cx("mt-1 flex size-3.5 shrink-0 items-center justify-center rounded-full border", chosen ? "border-accent" : "border-mute")}>
                  {chosen && <span className="size-2 rounded-full bg-accent" />}
                </span>
                <span>
                  <span className="block text-ui font-semibold text-ink">{term(mode.term)}</span>
                  <span className="block text-small text-mute">{mode.text}</span>
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={io.disconnect}
          className="self-start cursor-pointer text-small text-mute underline-offset-2 hover:text-ink hover:underline"
        >
          Disconnect
        </button>
      </div>
    </>,
    document.body,
  );
}

export function ConnectionChip() {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const draft = useDraft();
  const earlier = useEarlierDraft();
  const { restore, forget } = useRestoreEarlier();
  const [menu, setMenu] = useState<DOMRect | null>(null);
  const [review, setReview] = useState(false);
  const link = useLink();

  if (draft.offline) {
    return (
      <span
        title="Working on a file: changes are kept when you save it"
        className="flex h-8 items-center gap-1.5 rounded-full border border-line-strong px-3 text-body font-semibold text-mute"
      >
        <span className="size-2 rounded-full bg-mute" aria-hidden /> File
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={(event) => setMenu(event.currentTarget.getBoundingClientRect())}
        title="Connection, and when changes go to the keyboard"
        className="flex h-8 cursor-pointer items-center gap-2 rounded-full border border-line-strong pr-2 pl-3 text-body font-semibold text-ink transition-colors hover:border-mute"
      >
        <span
          className={cx("size-2 rounded-full", link.lost ? "bg-danger" : "bg-ok shadow-[0_0_6px_var(--color-ok)]")}
          aria-hidden
        />
        <span className="max-w-32 truncate max-lg:hidden">{bundle.info.product_name || term("area.device")}</span>
        {link.lost && <span className="text-danger">not connected</span>}
        <span
          className={cx(
            "rounded-full px-2 py-0.5 text-small font-semibold",
            draft.live ? "bg-accent-fill text-on-accent" : "bg-hover text-ink",
            // Without the keyboard it is always Draft; a phone's bar needs the room.
            link.lost && "max-sm:hidden",
          )}
        >
          {term(draft.live ? "send.live" : "send.draft")}
        </span>
        <ChevronDownIcon size={11} className="text-mute" />
      </button>

      {link.lost ? (
        <span className="flex h-8 items-center gap-1 rounded-full border border-line-strong pr-1 pl-3 text-body text-mute max-sm:pl-1">
          {/* A phone's bar has room for Reconnect only. */}
          <span className="max-sm:hidden">
            {draft.size > 0 ? `${plural(draft.size, "change")} kept for when it is back` : "Your changes are kept"}
          </span>
          {link.reconnect && (
            <button type="button" onClick={link.reconnect} className="cursor-pointer rounded-full bg-accent-fill px-2.5 py-0.5 font-semibold text-on-accent">
              Reconnect
            </button>
          )}
        </span>
      ) : earlier ? (
        <span className="flex h-8 items-center gap-1 rounded-full border border-warn/60 bg-warn/10 pr-1 pl-3 text-body text-ink">
          {plural(earlier.size, "change")} from before, not on the keyboard
          <button type="button" onClick={() => void restore(earlier)} className="cursor-pointer rounded-full bg-accent-fill px-2.5 py-0.5 font-semibold text-on-accent">
            Restore
          </button>
          <button type="button" onClick={() => forget(earlier)} className="cursor-pointer rounded-full px-2 py-0.5 text-mute hover:text-ink">
            Forget
          </button>
        </span>
      ) : draft.sending ? (
        <span role="status" className="flex items-center gap-1.5 text-body text-accent">
          <SpinnerIcon size={13} /> {draft.sendingText}
        </span>
      ) : draft.live && !draft.waiting ? null : draft.size === 0 ? (
        <span className="text-body text-mute max-md:hidden">Up to date</span>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setReview(true)}
            title="See what changes, then send it to the keyboard"
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent-fill px-3 text-body font-semibold text-on-accent hover:brightness-110"
          >
            <span className="max-sm:hidden">Review & send</span>
            <span className="sm:hidden">Send</span>
            <span className="rounded-full bg-on-accent/20 px-1.5 text-small tnum">{draft.size}</span>
          </button>
        </>
      )}

      {!link.lost && !draft.sending && <OtherHalfPill />}
      {menu && <ModeMenu at={menu} onClose={() => setMenu(null)} />}
      {review && <ReviewWindow onClose={() => setReview(false)} />}
    </div>
  );
}
