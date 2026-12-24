// Pick Key's search: what Enter picks is named in the box. In the mini picker
// it is as GLIDE's: its own line, saying what it finds there.

import { useEffect, useRef } from "react";
import { cx } from "../shared/cx";
import { SearchIcon } from "../shared/icons";
import { hasDesktopInput } from "../shared/use-phone";

export function PickSearchBox({
  query,
  onQuery,
  onEnter,
  enterLabel,
  keysOnly,
  compact,
  focusOn,
}: {
  query: string;
  onQuery: (query: string) => void;
  /** Picks the first result; null when there is none. */
  onEnter: (() => void) | null;
  /** The first result's word, shown while searching. */
  enterLabel: string | null;
  /** It finds plain keys only. */
  keysOnly: boolean;
  compact: boolean;
  /** On a desktop the box takes the focus as the picker opens, and again when this changes; left out, never. */
  focusOn?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focusOn !== undefined && hasDesktopInput()) input.current?.focus({ preventScroll: true });
  }, [focusOn]);
  return (
    <div className="relative min-w-48 flex-1">
      <SearchIcon size={compact ? 13 : 15} className={cx("pointer-events-none absolute top-1/2 -translate-y-1/2 text-mute", compact ? "left-2.5" : "left-3.5")} />
      <input
        ref={input}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && onEnter) {
            event.preventDefault();
            onEnter();
          }
        }}
        placeholder={keysOnly ? "Search keys…" : compact ? "Search keys, layers, behaviors…" : "Search keys, symbols, layers, behaviors…"}
        aria-label="Search keys"
        className={cx(
          "w-full border border-line-strong text-ink placeholder:text-mute focus:border-accent focus:outline-none",
          compact ? "h-8 rounded-lg bg-panel pr-24 pl-8 text-small" : "h-[38px] rounded-xl bg-hover pr-4 pl-10 text-ui",
        )}
      />
      {enterLabel !== null && (
        <span className="pointer-events-none absolute top-1/2 right-2.5 max-w-24 -translate-y-1/2 truncate text-caption text-faint">
          {compact ? `Enter: ${enterLabel}` : `↵ ${enterLabel}`}
        </span>
      )}
    </div>
  );
}
