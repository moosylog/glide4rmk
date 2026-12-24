// The parts the behavior editors share, GLIDE's: a boxed field, a wide toggle
// button and the description.

import type { ReactNode } from "react";
import { SectionLabel, TextInput } from "../../shared/kit";
import { cx } from "../../shared/cx";
import { useTerms } from "../../shared/terms";

/** A group of settings in its own box. */
export function FieldBox({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 flex-col gap-2.5 rounded-xl border border-line bg-panel p-4">{children}</div>;
}

/** One of a row of equal buttons: pressed is lit. */
export function Wide({ on, onClick, disabled = false, title, children }: { on: boolean; onClick: () => void; disabled?: boolean; title?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-disabled={disabled || undefined}
      title={title}
      onClick={disabled ? undefined : onClick}
      className={cx(
        "min-w-18 flex-1 rounded-lg border py-2 text-body font-semibold transition-colors",
        disabled ? "opacity-40" : "cursor-pointer",
        on ? "border-accent bg-accent-dim/40 text-accent" : "border-line-strong text-mute hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/** What a behavior is for, in your words. */
export function Description({ value, onChange, placeholder }: { value: string; onChange: (next: string) => void; placeholder: string }) {
  const term = useTerms();
  return (
    <>
      <SectionLabel>{term("behavior.description")}</SectionLabel>
      <TextInput value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={term("behavior.description")} />
    </>
  );
}
