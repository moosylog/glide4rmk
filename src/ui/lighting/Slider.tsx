// A lighting slider. Dragging only shows the value (`onChange`); it is taken
// when the slider is let go (`onRelease`), so nothing is written to the keyboard
// on the way there.

import { useRef } from "react";
import { cx } from "../shared/cx";

export function Slider({
  label,
  value,
  onChange,
  onRelease,
  disabled,
  track,
  min = 0,
  max = 255,
  percent,
  wide,
}: {
  label: string;
  value: number;
  /** Every step of a drag: show it, do not store it. */
  onChange: (v: number) => void;
  /** The value it was left at. */
  onRelease: (v: number) => void;
  disabled?: boolean;
  /** Optional CSS gradient for the track. */
  track?: string;
  /** Range bounds; wire values are 0–255 unless the device says otherwise. */
  min?: number;
  max?: number;
  /** Show the value as a share of `max`, for brightness and speed. */
  percent?: boolean;
  /** Room for a longer name, such as a firmware setting's. */
  wide?: boolean;
}) {
  const holding = useRef(false);
  const dragged = useRef<number | null>(null);
  const hold = () => {
    holding.current = true;
  };
  const letGo = () => {
    holding.current = false;
    if (dragged.current !== null) onRelease(dragged.current);
    dragged.current = null;
  };
  return (
    <label className={cx("flex items-center gap-2.5 text-body text-mute", disabled && "opacity-40")}>
      <span className={cx("shrink-0", wide ? "w-28" : "w-14")}>{label}</span>
      <span className="relative flex min-w-0 flex-1 items-center">
        {track && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full border border-line"
            style={{ background: track }}
          />
        )}
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          disabled={disabled}
          onPointerDown={hold}
          onKeyDown={hold}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onLostPointerCapture={letGo}
          onKeyUp={letGo}
          onBlur={letGo}
          onChange={(e) => {
            const next = Number(e.target.value);
            dragged.current = next;
            onChange(next);
            // Set some other way than by a drag or a held key: already let go.
            if (!holding.current) letGo();
          }}
          className={cx("relative w-full accent-(--color-accent)", track && "opacity-90")}
        />
      </span>
      <span className="tnum w-9 shrink-0 text-right text-small text-faint">
        {percent ? `${value === 0 ? 0 : Math.max(1, Math.round((value / max) * 100))}%` : value}
      </span>
    </label>
  );
}
