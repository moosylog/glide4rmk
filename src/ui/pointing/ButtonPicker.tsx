// The button Drag, Press and CursorRemap use, as GLIDE's click choice: a big
// mouse whose parts are clicked, beside the five buttons by name, each with a
// small mouse showing which it is (CursorRemap also has Nothing). A mask the
// window cannot name shows no choice and says it is kept as it is.

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingModeKind } from "../../model/pointing";
import { MOUSE_BUTTONS, pointingButton, withPointingButton, type MouseButton } from "../../model/pointing-settings";
import { SectionLabel, cx } from "../kit";
import type { TermId } from "../terms";
import { MouseDrawing } from "./MouseDrawing";
import { usePadWords } from "./padWords";

const SUB: Partial<Record<MouseButton, TermId>> = { middle: "pad.buttonSub.middle", back: "pad.buttonSub.back", forward: "pad.buttonSub.forward" };

export function ButtonPicker({ mode, onChange }: { mode: PointingMode; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const [hover, setHover] = useState<MouseButton | null>(null);
  const button = pointingButton(mode);
  if (!button) return null;
  const pick = (choice: MouseButton | "none") => onChange(withPointingButton(mode, choice));
  const names = Object.fromEntries(MOUSE_BUTTONS.map((b) => [b, term(`pad.button.${b}`)])) as Record<MouseButton, string>;
  const choice = (value: MouseButton | "none") => {
    const on = button.button === value;
    const sub = value === "none" ? undefined : SUB[value];
    return (
      <button
        key={value}
        type="button"
        data-testid={`pad-button-${value}`}
        aria-pressed={on}
        onClick={() => pick(value)}
        onMouseEnter={() => value !== "none" && setHover(value)}
        onMouseLeave={() => setHover(null)}
        className={cx(
          "flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-1 text-left transition-colors duration-120",
          on ? "mouse-on border-accent-fill bg-accent-fill text-on-accent shadow-sm" : "border-line text-ink hover:bg-raised",
        )}
      >
        {value === "none" ? <span className="h-7 w-5 shrink-0" /> : <MouseDrawing selected={value} className="h-7 w-5 shrink-0" />}
        <span className="min-w-0">
          <span className="block text-body font-semibold">{term(`pad.button.${value}`)}</span>
          {sub && <span className={cx("block text-caption", on ? "text-on-accent" : "text-faint")}>{term(sub)}</span>}
        </span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3" data-testid="pad-button-picker">
      <SectionLabel>{term(`pad.button.${pointingModeKind(mode)}` as TermId)}</SectionLabel>
      <div className="flex items-center gap-4 max-sm:flex-col sm:items-start">
        <div className="shrink-0 text-center">
          <MouseDrawing selected={button.button} hover={hover} onPick={pick} onHover={setHover} names={names} className="mouse-big h-36 w-24" />
          <div className="text-caption text-faint">{term("pad.mouseHint")}</div>
        </div>
        <div className="grid w-full flex-1 grid-cols-1 gap-1.5 max-sm:grid-cols-2">
          {MOUSE_BUTTONS.map(choice)}
          {button.allowsNone && choice("none")}
        </div>
      </div>
      {button.button === null && <p className="text-small text-faint">{term("pad.button.other")}</p>}
      <p className="text-small text-faint">{term("pad.thumbNote")}</p>
    </div>
  );
}
