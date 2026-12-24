// A mouse button, as GLIDE's click choice: a big mouse whose parts are
// clicked, beside the buttons by name (and Nothing where a tap may send none).
// What the thumb buttons are is on the (i). Where the button cannot be chosen
// the mouse only shows it, with a lock and a short line, the reason on the
// (i). A mask the window cannot name shows no choice and says it is kept.

import { useState } from "react";
import { MOUSE_BUTTONS, type MouseButton } from "../../model/pointing-settings";
import { cx } from "../shared/cx";
import { useInfo } from "./Info";
import { MouseDrawing } from "../shared/canvas/MouseDrawing";
import type { TermId } from "../shared/terms";
import { usePadWords } from "./padWords";

/** Why the button cannot be chosen here: the line shown, and the reason behind it. */
export interface Fixed {
  says: string;
  why: string;
}

const CHOICE = "flex min-h-9 items-center justify-center rounded-lg border px-2 text-center text-body font-semibold transition-colors duration-120";
const ON = "border-accent-fill bg-accent-fill text-on-accent shadow-sm";

function LockIcon() {
  return (
    <svg className="size-4 shrink-0 text-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function ButtonPicker({
  value,
  allowsNone,
  fixed,
  label,
  onPick,
}: {
  value: MouseButton | "none" | null;
  allowsNone: boolean;
  fixed?: Fixed | null;
  /** What the choice is, for a screen reader. */
  label: string;
  onPick: (button: MouseButton | "none") => void;
}) {
  const { term } = usePadWords();
  const why = useInfo(term("pad.aboutTap"), fixed?.why ?? term("pad.thumbNote"));
  const [hover, setHover] = useState<MouseButton | null>(null);
  const names = Object.fromEntries(MOUSE_BUTTONS.map((b) => [b, term(`pad.button.${b}` as TermId)])) as Record<MouseButton, string>;

  if (fixed && value !== null) {
    return (
      <div className="flex flex-col gap-2" data-testid="pad-button-picker">
        <div className="flex items-center gap-3">
          <MouseDrawing selected={value} className="h-28 w-[4.7rem] shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
            <button type="button" data-testid={`pad-button-${value}`} aria-pressed="true" aria-disabled="true" className={cx(CHOICE, ON, "cursor-default px-3")}>
              {term(`pad.button.${value}`)}
            </button>
            <p className="flex items-center gap-1.5 text-small text-mute">
              <LockIcon />
              <span data-testid="pad-tap-fixed">{fixed.says}</span>
            </p>
          </div>
          {why.button}
        </div>
        {why.note}
      </div>
    );
  }

  const choices: Array<MouseButton | "none"> = allowsNone ? [...MOUSE_BUTTONS, "none"] : [...MOUSE_BUTTONS];
  return (
    <div className="flex flex-col gap-2" data-testid="pad-button-picker">
      <div className="flex items-center gap-3">
        {/* The mouse is the picture and a second way to choose; the named buttons are what the keyboard and a screen reader use. */}
        <MouseDrawing selected={value} hover={hover} onPick={onPick} onHover={setHover} names={names} className="mouse-big h-40 w-[6.7rem] shrink-0" />
        <div role="group" aria-label={label} className="grid min-w-0 flex-1 grid-cols-1 gap-1">
          {choices.map((button) => (
            <button
              key={button}
              type="button"
              data-testid={`pad-button-${button}`}
              aria-pressed={value === button}
              onClick={() => onPick(button)}
              onMouseEnter={() => button !== "none" && setHover(button)}
              onMouseLeave={() => setHover(null)}
              className={cx(CHOICE, "cursor-pointer", value === button ? ON : "border-line text-ink hover:bg-raised")}
            >
              {term(`pad.button.${button}`)}
            </button>
          ))}
        </div>
        <span className="self-start">{why.button}</span>
      </div>
      {value === null && <p className="text-small text-mute">{term("pad.button.other")}</p>}
      {why.note}
    </div>
  );
}
