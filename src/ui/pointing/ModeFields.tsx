// A touchpad mode's settings besides its speed, each only where the mode has
// it: GLIDE's Flip horizontal / Flip vertical, the directions Caret and Keypad
// use, the keys they press (through the key picker), and the mouse button
// Drag, Press and CursorRemap use, by name. The rules are model/pointing-settings.ts.

import { useState } from "react";
import type { HidKeyCode, PointingMode } from "../../model/action-types";
import { pointingModeKind } from "../../model/pointing";
import {
  MOUSE_BUTTONS,
  pointingButton,
  pointingDirections,
  pointingFlips,
  pointingKeys,
  withPointingButton,
  withPointingDirection,
  withPointingFlip,
  withPointingKey,
  type MouseButton,
  type PointingAxis,
  type PointingKeyField,
} from "../../model/pointing-settings";
import { SectionLabel, cx } from "../kit";
import { PickKeycode } from "../keymap/PickKey";
import type { TermId } from "../terms";
import { useKeyText } from "../useKeyText";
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

function KeyField({ field, code, onPick }: { field: PointingKeyField; code: HidKeyCode; onPick: (code: HidKeyCode) => void }) {
  const { term } = usePadWords();
  const keyText = useKeyText();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        data-testid={`pad-key-${field}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer items-center justify-between rounded-md border border-line bg-well px-2 py-1 text-body text-mute hover:border-line-strong"
      >
        <span>{term(`pad.key.${field}` as TermId)}</span>
        <span className="font-mono text-ink">{keyText.label({ Key: { Hid: code } })}</span>
      </button>
      {open && (
        <div className="mt-2 rounded-lg border border-line-soft bg-well p-2">
          <PickKeycode
            onPick={(picked) => {
              onPick(picked);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function KeysField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const keys = pointingKeys(mode);
  if (keys.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term("pad.keys")}</SectionLabel>
      <div className="flex flex-col gap-1">
        {keys.map(({ field, code }) => (
          <KeyField key={field} field={field} code={code} onPick={(picked) => onChange(withPointingKey(mode, field, picked))} />
        ))}
      </div>
    </div>
  );
}

export function ButtonField({ mode, onChange }: { mode: PointingMode; onChange: Change }) {
  const { term } = usePadWords();
  const button = pointingButton(mode);
  if (!button) return null;
  const choices: Array<MouseButton | "none"> = [...MOUSE_BUTTONS, ...(button.allowsNone ? (["none"] as const) : [])];
  return (
    <div className="flex flex-col gap-2">
      <SectionLabel>{term(`pad.button.${pointingModeKind(mode)}` as TermId)}</SectionLabel>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => (
          <Toggle key={choice} testId={`pad-button-${choice}`} on={button.button === choice} onClick={() => onChange(withPointingButton(mode, choice))}>
            {term(`pad.button.${choice}`)}
          </Toggle>
        ))}
      </div>
      {button.button === null && <p className="text-small text-faint">{term("pad.button.other")}</p>}
    </div>
  );
}
