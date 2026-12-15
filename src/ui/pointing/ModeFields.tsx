// A touchpad mode's direction settings, each only where the mode has it.
// Direction is said by what it does, as GLIDE says it ("Reverse up–down",
// "Reverse scroll direction", for keys "Swap the left and right keys"), each
// with its icon, and shown: "Finger → · pointer ←", your finger one way and
// where the pointer, the page or the key goes now. Then the directions Caret and Keypad use. Their keys
// are KeyPad.tsx, the button ButtonPicker.tsx; the rules model/pointing-settings.ts.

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
import { SectionLabel, cx } from "../kit";
import { usePadWords } from "./padWords";

type Change = (mode: PointingMode) => void;

const AXES: readonly PointingAxis[] = ["x", "y"];

/** A choice that is on or off, as GLIDE's toggle buttons, with an icon. */
function Toggle({ on, onClick, testId, icon, children }: { on: boolean; onClick: () => void; testId: string; icon?: ReactNode; children: string }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 py-1.5 text-body font-semibold transition-colors duration-120",
        on ? "border-accent bg-accent-fill text-on-accent shadow-sm" : "border-line bg-raised text-mute hover:text-ink",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Two arrows facing apart on an axis, split by a mirror line: "reverse". */
function FlipIcon({ axis }: { axis: PointingAxis }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-4 shrink-0", axis === "y" && "rotate-90")} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v16" strokeDasharray="2 2.5" />
      <path d="M9 12H3M6 9l-3 3 3 3M15 12h6M18 9l3 3-3 3" />
    </svg>
  );
}

const ROTATE = { right: 0, down: 90, left: 180, up: 270 } as const;

function Arrow({ to, accent }: { to: keyof typeof ROTATE; accent?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("size-4", accent ? "text-accent" : "text-mute")} style={{ transform: `rotate(${ROTATE[to]}deg)` }} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h15M14 7l5 5-5 5" />
    </svg>
  );
}

/** Your finger right and up, and where that takes the pointer, the page or the key now. */
function FlipPicture({ motion, flips }: { motion: PointingMotion; flips: Record<PointingAxis, boolean> }) {
  const { term } = usePadWords();
  const row = (axis: PointingAxis) => {
    const to = axis === "x" ? (flips.x ? "left" : "right") : flips.y ? "down" : "up";
    return (
      <div key={axis} className="flex items-center gap-1 text-small text-mute" data-testid={`pad-flip-shows-${axis}`} data-to={to}>
        <span>{term("pad.finger")}</span>
        <Arrow to={axis === "x" ? "right" : "up"} />
        <span className="px-1 text-faint">·</span>
        <span className={cx(flips[axis] ? "font-semibold text-accent" : "text-ink")}>{term(`pad.result.${motion}`)}</span>
        <Arrow to={to} accent={flips[axis]} />
      </div>
    );
  };
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-line-soft bg-well px-3 py-2" title={term("pad.flipShows")}>
      {AXES.map(row)}
    </div>
  );
}

export function DirectionField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const flips = pointingFlips(mode);
  const motion = pointingMotion(mode);
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term("pad.direction")}</SectionLabel>
      <div className="flex flex-wrap gap-2">
        {AXES.map((axis) => (
          <Toggle key={axis} testId={`pad-flip-${axis}`} on={flips[axis]} icon={<FlipIcon axis={axis} />} onClick={() => onChange(withPointingFlip(mode, axis, !flips[axis]))}>
            {term(`pad.flip.${motion}.${axis}`)}
          </Toggle>
        ))}
      </div>
      <FlipPicture motion={motion} flips={flips} />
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
