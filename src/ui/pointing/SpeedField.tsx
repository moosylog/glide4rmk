// A touchpad mode's speed, as GLIDE shows it: a slider over seven steps from
// slower to faster, the step's name, and on request the exact numbers behind
// it (multiplier and divisor per axis, or Caret's and Keypad's motion per key).
// The numbers open by themselves when they are not one of the steps.

import { useState } from "react";
import type { PointingMode } from "../../model/action-types";
import { pointingMotion } from "../../model/pointing-settings";
import {
  POINTING_SPEED_STEPS,
  pointingSpeed,
  pointingSpeedNumbers,
  withPointingSpeed,
  withPointingSpeedNumber,
} from "../../model/pointing-speed";
import { NumberField } from "../lighting/EffectEditor";
import { SectionLabel } from "../kit";
import type { TermId } from "../terms";
import { SPEED_WORDS, usePadWords } from "./padWords";

export function SpeedField({ mode, onChange }: { mode: PointingMode; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const speed = pointingSpeed(mode);
  // null: open by itself when the numbers are not one of the steps.
  const [showExact, setShowExact] = useState<boolean | null>(null);
  const exactOpen = showExact ?? !speed?.exact;
  const word = speed === null ? term("pad.speedOff") : speed.exact ? SPEED_WORDS[speed.step] : term("pad.speedAbout", { speed: SPEED_WORDS[speed.step].toLowerCase() });

  return (
    <div className="flex flex-col gap-2" data-testid="pad-speed-field">
      <div className="flex items-center justify-between">
        <SectionLabel>Speed</SectionLabel>
        <span data-testid="pad-speed-word" className="text-body font-semibold text-ink">
          {word}
        </span>
      </div>
      {speed !== null && (
        <>
          <input
            data-testid="pad-speed"
            aria-label="Speed"
            type="range"
            min={0}
            max={POINTING_SPEED_STEPS.length - 1}
            step={1}
            value={speed.step}
            onChange={(event) => onChange(withPointingSpeed(mode, Number(event.target.value)))}
            className="w-full accent-[var(--color-accent)]"
          />
          <div className="flex justify-between text-caption text-faint">
            <span>{term("pad.slower")}</span>
            <span>{SPEED_WORDS[3]}</span>
            <span>{term("pad.faster")}</span>
          </div>
        </>
      )}
      <button
        type="button"
        data-testid="pad-exact-toggle"
        aria-expanded={exactOpen}
        onClick={() => setShowExact(!exactOpen)}
        className="cursor-pointer self-start text-caption font-semibold text-accent hover:underline"
      >
        {exactOpen ? term("pad.exactHide") : term("pad.exact")}
      </button>
      {exactOpen && (
        <div className="flex flex-col gap-1.5" data-testid="pad-exact">
          {pointingSpeedNumbers(mode).map((number) => (
            <NumberField
              key={number.path}
              clamp
              label={term(`pad.num.${number.part}` as TermId, { axis: term(`pad.axis.${number.axis}` as TermId) })}
              min={number.min}
              max={number.max}
              value={number.value}
              onChange={(value) => onChange(withPointingSpeedNumber(mode, number.path, value))}
            />
          ))}
        </div>
      )}
      {speed !== null && pointingMotion(mode) === "pointer" && (
        <p className="text-small leading-relaxed text-mute">{term("pad.speedKeys")}</p>
      )}
    </div>
  );
}
