// A mouse button, as GLIDE's click choice: a big mouse whose parts are
// clicked, beside the five buttons by name, each with a small mouse showing
// which it is (and Nothing where a tap may send none). Where the button cannot
// be chosen the choices are greyed out and `fixed` says why. A mask the window
// cannot name shows no choice and says it is kept as it is.

import { useState } from "react";
import { MOUSE_BUTTONS, type MouseButton } from "../../model/pointing-settings";
import { cx } from "../kit";
import type { TermId } from "../terms";
import { MouseDrawing } from "./MouseDrawing";
import { usePadWords } from "./padWords";

const SUB: Partial<Record<MouseButton, TermId>> = { middle: "pad.buttonSub.middle", back: "pad.buttonSub.back", forward: "pad.buttonSub.forward" };

export function ButtonPicker({
  value,
  allowsNone,
  fixed,
  onPick,
}: {
  value: MouseButton | "none" | null;
  allowsNone: boolean;
  /** Why the button cannot be chosen here; the choices are then greyed out. */
  fixed?: string | null;
  onPick: (button: MouseButton | "none") => void;
}) {
  const { term } = usePadWords();
  const [hover, setHover] = useState<MouseButton | null>(null);
  const names = Object.fromEntries(MOUSE_BUTTONS.map((b) => [b, term(`pad.button.${b}`)])) as Record<MouseButton, string>;
  const choice = (button: MouseButton | "none") => {
    const on = value === button;
    const sub = button === "none" ? undefined : SUB[button];
    return (
      <button
        key={button}
        type="button"
        data-testid={`pad-button-${button}`}
        aria-pressed={on}
        disabled={!!fixed && !on}
        title={fixed && !on ? fixed : undefined}
        onClick={() => !fixed && onPick(button)}
        onMouseEnter={() => button !== "none" && !fixed && setHover(button)}
        onMouseLeave={() => setHover(null)}
        className={cx(
          "flex items-center gap-2.5 rounded-lg border px-2.5 py-1 text-left transition-colors duration-120",
          on ? "mouse-on border-accent-fill bg-accent-fill text-on-accent shadow-sm" : "border-line text-ink hover:bg-raised",
          fixed ? (on ? "cursor-default" : "cursor-not-allowed opacity-40 hover:bg-transparent") : "cursor-pointer",
        )}
      >
        {button === "none" ? <span className="h-7 w-5 shrink-0" /> : <MouseDrawing selected={button} className="h-7 w-5 shrink-0" />}
        <span className="min-w-0">
          <span className="block text-body font-semibold">{term(`pad.button.${button}`)}</span>
          {sub && <span className={cx("block text-caption", on ? "text-on-accent" : "text-faint")}>{term(sub)}</span>}
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3" data-testid="pad-button-picker">
      <div className="flex items-center gap-4 max-sm:flex-col sm:items-start">
        <div className="shrink-0 text-center">
          <MouseDrawing
            selected={value}
            hover={hover}
            onPick={fixed ? undefined : onPick}
            onHover={fixed ? undefined : setHover}
            names={names}
            className={cx("h-36 w-24", !fixed && "mouse-big")}
          />
          {!fixed && <div className="text-caption text-faint">{term("pad.mouseHint")}</div>}
        </div>
        <div className="grid w-full flex-1 grid-cols-1 gap-1.5 max-sm:grid-cols-2">
          {MOUSE_BUTTONS.map(choice)}
          {allowsNone && choice("none")}
        </div>
      </div>
      {fixed && (
        <p data-testid="pad-tap-fixed" className="text-small text-mute">
          {fixed}
        </p>
      )}
      {value === null && <p className="text-small text-faint">{term("pad.button.other")}</p>}
      {!fixed && <p className="text-small text-faint">{term("pad.thumbNote")}</p>}
    </div>
  );
}
