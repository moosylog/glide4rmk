// The start screen's card (ADR 0134): an icon tile, a title over one line, and a
// chevron, in one button; what belongs to the card (a field, a choice, a reason)
// sits inside it, under the title. Open's dialog shows the same card.

import type { ReactNode, Ref } from "react";
import { cx } from "./shared/cx";
import { ChevronRightIcon, SpinnerIcon } from "./shared/icons";

export interface StartCardProps {
  icon: ReactNode;
  title: ReactNode;
  /** Names what the card sits in (a dialog) by its title. */
  titleId?: string;
  line: ReactNode;
  onClick: () => void;
  /** The one card a first visit starts with: the accent. */
  accent?: boolean;
  /** The title row cannot be pressed. */
  disabled?: boolean;
  /** Set aside: another card is at work, or this one cannot work here. */
  dimmed?: boolean;
  /** A spinner in the chevron's place. */
  busy?: boolean;
  /** For a card that opens in place: whether it is open. */
  expanded?: boolean;
  /** A stronger border: a file is dragged over it, or it failed. */
  tone?: "drag" | "error";
  buttonRef?: Ref<HTMLButtonElement>;
  children?: ReactNode;
}

export function StartCard({ icon, title, titleId, line, onClick, accent, disabled, dimmed, busy, expanded, tone, buttonRef, children }: StartCardProps) {
  return (
    <div
      data-card
      data-accent={accent || undefined}
      className={cx(
        "rounded-2xl border bg-panel transition-all duration-150",
        // The focus ring goes round the whole card, not through what it holds.
        "has-[>button:focus-visible]:outline-2 has-[>button:focus-visible]:outline-offset-2 has-[>button:focus-visible]:outline-accent has-[>button:focus-visible]:outline-solid",
        tone === "drag" ? "border-accent bg-raised" : tone === "error" ? "border-danger/40" : accent ? "border-select" : "border-line-soft",
        !disabled && "hover:-translate-y-px",
        !disabled && !accent && !tone && "hover:border-line-strong",
        dimmed && "opacity-60",
      )}
    >
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-expanded={expanded}
        onClick={onClick}
        className="group flex w-full cursor-pointer items-center gap-4 p-5 text-left focus-visible:outline-none! disabled:cursor-not-allowed"
      >
        <span
          className={cx(
            "flex size-11 shrink-0 items-center justify-center rounded-xl",
            accent ? "bg-accent-fill text-on-accent" : "border border-line bg-raised text-mute",
          )}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span id={titleId} className="flex items-center gap-2 text-title font-semibold text-ink">
            {title}
          </span>
          <span className="mt-0.5 block text-body text-mute">{line}</span>
        </span>
        <span className={cx("shrink-0", accent ? "text-accent" : "text-faint")}>
          {busy ? (
            <SpinnerIcon size={18} className="text-accent" />
          ) : (
            <ChevronRightIcon size={18} className={cx("transition-transform", expanded && "rotate-90")} />
          )}
        </span>
      </button>
      {/* Under the title, from its left edge; a phone gives it the whole card. */}
      {children && <div className="-mt-2 px-5 pb-5 sm:pl-20">{children}</div>}
    </div>
  );
}
