// A touchpad mode's direction settings, each only where the mode has it:
// GLIDE's Flip horizontal / Flip vertical, and the directions Caret and Keypad
// use. Their keys are KeyPad.tsx, the button ButtonPicker.tsx; the rules are
// model/pointing-settings.ts.

import type { PointingMode } from "../../model/action-types";
import {
  pointingDirections,
  pointingFlips,
  withPointingDirection,
  withPointingFlip,
  type PointingAxis,
} from "../../model/pointing-settings";
import { SectionLabel, cx } from "../kit";
import { usePadWords } from "./padWords";

type Change = (mode: PointingMode) => void;

const AXES: readonly PointingAxis[] = ["x", "y"];

/** A choice that is on or off, as GLIDE's toggle buttons. */
function Toggle({ on, onClick, testId, children }: { on: boolean; onClick: () => void; testId: string; children: string }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "flex-1 cursor-pointer rounded-lg border px-2 py-1.5 text-body font-semibold transition-colors duration-120",
        on ? "border-accent bg-accent-fill text-on-accent shadow-sm" : "border-line bg-raised text-mute hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function DirectionField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const flips = pointingFlips(mode);
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term("pad.direction")}</SectionLabel>
      <div className="flex gap-2">
        {AXES.map((axis) => (
          <Toggle key={axis} testId={`pad-flip-${axis}`} on={flips[axis]} onClick={() => onChange(withPointingFlip(mode, axis, !flips[axis]))}>
            {term(axis === "x" ? "pad.flipX" : "pad.flipY")}
          </Toggle>
        ))}
      </div>
    </div>
  );
}

export function DirectionsField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const directions = pointingDirections(mode);
  if (!directions) return null;
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term("pad.directions")}</SectionLabel>
      <div className="flex gap-2">
        {AXES.map((axis) => (
          <Toggle key={axis} testId={`pad-axis-${axis}`} on={directions[axis]} onClick={() => onChange(withPointingDirection(mode, axis, !directions[axis]))}>
            {term(`pad.axis.${axis}`)}
          </Toggle>
        ))}
      </div>
    </div>
  );
}
