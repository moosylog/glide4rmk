// Shared chrome primitives — one visual language for panels, chips, buttons.

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { WarningIcon } from "./icons";
import { cx } from "./cx";

export function Panel({
  children,
  className,
  "data-card": card,
}: {
  children: ReactNode;
  className?: string;
  /** Names the card for tests. */
  "data-card"?: string;
}) {
  return (
    <div data-card={card} className={cx("rounded-xl border border-line-soft bg-panel", className)}>
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-small font-semibold uppercase tracking-[0.09em] text-faint">
      {children}
    </div>
  );
}

export function Chip({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "danger" | "ok";
  className?: string;
}) {
  const tones = {
    neutral: "border-line text-mute",
    accent: "border-accent-deep/60 text-accent bg-accent-dim/30",
    danger: "border-danger/50 text-danger bg-danger-dim/30",
    ok: "border-ok/40 text-ok",
  } as const;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-small font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "ghost" | "outline" | "danger";

/** A button. With `disabled` and a `reason`, it stays focusable and says why
 *  it cannot be used (hover title and accessible description), rather than
 *  going silently grey. */
export function Button({
  variant = "outline",
  className,
  reason,
  disabled,
  onClick,
  title,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; reason?: string }) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-accent-fill text-on-accent font-semibold hover:brightness-110 disabled:opacity-40 disabled:hover:brightness-100 aria-disabled:opacity-40 aria-disabled:hover:brightness-100",
    ghost: "text-mute hover:text-ink hover:bg-hover disabled:opacity-40 aria-disabled:opacity-40 aria-disabled:hover:bg-transparent",
    outline:
      "border border-line text-ink hover:border-line-strong hover:bg-raised disabled:opacity-40 aria-disabled:opacity-40 aria-disabled:hover:bg-transparent",
    danger:
      "border border-danger/50 text-danger hover:bg-danger-dim/40 disabled:opacity-40 aria-disabled:opacity-40 aria-disabled:hover:bg-transparent",
  };
  const explained = Boolean(disabled && reason);
  return (
    <button
      type="button"
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-ui transition-colors duration-150 disabled:cursor-not-allowed aria-disabled:cursor-not-allowed",
        variants[variant],
        className,
      )}
      disabled={explained ? undefined : disabled}
      aria-disabled={explained ? true : undefined}
      title={explained ? reason : title}
      onClick={explained ? (event) => event.preventDefault() : onClick}
      {...rest}
    />
  );
}

export function TextInput({
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "w-full rounded-lg border border-line bg-well px-2.5 py-1.5 text-ui text-ink placeholder:text-faint",
        "transition-colors duration-150 focus:border-accent-deep",
        className,
      )}
      {...rest}
    />
  );
}

/** The contextual inspector shell — a right column on wide viewports,
 *  stacked under the canvas on narrow ones. */
export function InspectorShell({ children }: { children: ReactNode }) {
  return (
    <aside className="flex w-full shrink-0 flex-col overflow-y-auto rounded-2xl border border-line-soft bg-panel p-4 max-lg:min-h-[240px] lg:w-[330px]">
      {children}
    </aside>
  );
}

export function Row({
  label,
  children,
  mono,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1">
      <span className="text-body text-mute">{label}</span>
      <span className={cx("tnum text-right text-body text-ink", mono && "font-mono")}>
        {children}
      </span>
    </div>
  );
}

export interface SegmentedItem<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
  disabled?: boolean;
}

/** The pill-shaped exclusive choice used by every brush, mode and kind picker.
 *  `fit` sizes segments to their labels instead of sharing the width equally;
 *  `grid3` wraps them into three columns. */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  size = "md",
  layout = "fill",
  className,
}: {
  items: readonly SegmentedItem<T>[];
  /** null selects nothing — the device has not told us which segment holds. */
  value: T | null;
  onChange: (value: T) => void;
  size?: "sm" | "md";
  layout?: "fill" | "fit" | "grid3";
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-lg border border-line-soft bg-well p-0.5",
        layout === "grid3" ? "grid grid-cols-3 gap-1" : "flex gap-0.5",
        className,
      )}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          title={item.title}
          disabled={item.disabled}
          onClick={() => onChange(item.value)}
          className={cx(
            "flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-1.5 font-medium transition-colors duration-120",
            "disabled:cursor-not-allowed disabled:opacity-40",
            size === "sm" ? "py-1 text-small" : "py-1.5 text-body",
            layout === "fill" && "flex-1",
            item.value === value ? "bg-raised text-ink shadow-sm" : "text-faint hover:text-mute",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** A failed device write, reported inline above the control that caused it. */
export function ErrorBanner({ message, className }: { message: string; className?: string }) {
  return (
    <div className={cx("flex items-center gap-2 text-body text-danger", className)}>
      <WarningIcon size={13} />
      <span className="min-w-0 flex-1 truncate" title={message}>
        {message}
      </span>
    </div>
  );
}
