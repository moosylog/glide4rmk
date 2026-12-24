// A pointing mode's direction settings, each only where the mode has it.
// Direction is shown by what it does: one tile for each axis, the mouse moving
// one way and where the pointer, the page or the key goes now. A tile pressed
// reverses it (for keys, swaps them); its full sentence is its name. Then the
// directions Caret and Keypad use. Their keys are KeyPad.tsx, the button
// ButtonPicker.tsx; the rules model/pointing-settings.ts.

import type { ReactNode } from "react";
import type { PointingMode } from "../../model/action-types";
import {
  pointingDirections,
  pointingFlips,
  pointingMotion,
  withPointingDirection,
  withPointingFlip,
  type PointingAxis,
  type PointingMotion,
} from "../../model/pointing-settings";
import { SectionLabel } from "../shared/kit";
import { cx } from "../shared/cx";
import { CheckMark } from "./CheckMark";
import { MouseDrawing } from "../shared/canvas/MouseDrawing";
import { usePadWords } from "./padWords";

type Change = (mode: PointingMode) => void;

const AXES: readonly PointingAxis[] = ["x", "y"];

const TOGGLE = "flex min-w-0 flex-1 cursor-pointer items-center justify-center rounded-lg border px-2 text-body font-semibold transition-colors duration-120";
const ON = "border-accent bg-accent-fill text-on-accent shadow-sm";
const OFF = "border-line bg-raised text-mute hover:text-ink";

/** A choice that is on or off, as GLIDE's toggle buttons. */
function Toggle({ on, onClick, testId, children }: { on: boolean; onClick: () => void; testId: string; children: ReactNode }) {
  return (
    <button type="button" data-testid={testId} aria-pressed={on} onClick={onClick} className={cx(TOGGLE, "gap-1.5 py-1.5", on ? ON : OFF)}>
      <CheckMark on={on} />
      {children}
    </button>
  );
}

const ROTATE = { right: 0, down: 90, left: 180, up: 270 } as const;

function Arrow({ to, className }: { to: keyof typeof ROTATE; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-5 shrink-0", className)} style={{ transform: `rotate(${ROTATE[to]}deg)` }} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h15M14 7l5 5-5 5" />
    </svg>
  );
}

/** What the movement moves: the pointer, the page or a key. */
function ResultIcon({ motion }: { motion: PointingMotion }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {/* A pointer, a page or a keycap. */}
      <path d={motion === "pointer" ? "M5 3l6 16 2-7 7-2z" : motion === "scroll" ? "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" : "M5 5h14v14H5zM9 9h6"} />
    </svg>
  );
}

export function DirectionField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const flips = pointingFlips(mode);
  const motion = pointingMotion(mode);
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term(motion === "keys" ? "pad.swapKeys" : "pad.direction")}</SectionLabel>
      <div className="flex gap-2">
        {AXES.map((axis) => {
          const on = flips[axis];
          const to = axis === "x" ? (on ? "left" : "right") : on ? "down" : "up";
          const name = term(`pad.flip.${motion}.${axis}`);
          return (
            <button
              key={axis}
              type="button"
              data-testid={`pad-flip-${axis}`}
              aria-pressed={on}
              aria-label={name}
              title={name}
              onClick={() => onChange(withPointingFlip(mode, axis, !on))}
              className={cx(TOGGLE, "flex-col gap-1.5 py-2", on ? ON : OFF)}
            >
              <span className="flex items-center gap-1" data-testid={`pad-flip-shows-${axis}`} data-to={to}>
                <MouseDrawing selected="none" className="pad-mouse h-5 w-3.5 shrink-0" />
                <Arrow to={axis === "x" ? "right" : "up"} />
                <span aria-hidden="true" className="w-2" />
                <ResultIcon motion={motion} />
                <Arrow to={to} />
              </span>
              <span className="flex items-center gap-1.5">
                <CheckMark on={on} />
                {term(`pad.axis.${axis}`)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DirectionsField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const directions = pointingDirections(mode);
  if (!directions) return null;
  return (
    <div className="flex min-w-48 flex-1 flex-col gap-2" role="group" aria-label={term("pad.directions")}>
      <SectionLabel>{term("pad.activeDirections")}</SectionLabel>
      <div className="flex gap-2">
        {AXES.map((axis) => (
          <Toggle key={axis} testId={`pad-axis-${axis}`} on={directions[axis]} onClick={() => onChange(withPointingDirection(mode, axis, !directions[axis]))}>
            <span aria-hidden="true">{axis === "x" ? "↔" : "↕"}&nbsp;</span>
            {term(`pad.axis.${axis}`)}
          </Toggle>
        ))}
      </div>
    </div>
  );
}
