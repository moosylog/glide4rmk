// The one big on/off that leads a panel (the lights, the effect): its name, one line on what it is now, and a
// switch. Everything below it greys out while it is off.

import { cx } from "../kit";

export function BigSwitch({ name, state, on, onChange, smallOnPhone }: {
  name: string;
  /** One line on what is on now, or what off means. */
  state: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** On a phone only the name and the switch, as wide as they are. */
  smallOnPhone?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cx(
        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
        on ? "border-accent bg-accent-dim" : "border-line-strong hover:border-mute",
        smallOnPhone && "max-sm:min-h-11 max-sm:w-auto max-sm:shrink-0 max-sm:px-3 max-sm:py-1.5",
      )}
    >
      <span className="min-w-0">
        <span className="block text-ui font-semibold text-ink">{name}</span>
        <span className={cx("block truncate text-small text-mute", smallOnPhone && "max-sm:hidden")}>{state}</span>
      </span>
      <span className={cx("flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors", on ? "bg-accent-fill" : "bg-line-strong")}>
        <span className={cx("size-4 rounded-full bg-panel transition-transform", on && "translate-x-4")} />
      </span>
    </button>
  );
}
