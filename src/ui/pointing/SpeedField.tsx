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
import { SectionLabel } from "../shared/kit";
import { cx } from "../shared/cx";
import type { TermId } from "../shared/terms";
import { useInfo } from "./Info";
import { SPEED_WORDS, usePadWords } from "./padWords";

export function SpeedField({ mode, onChange }: { mode: PointingMode; onChange: (mode: PointingMode) => void }) {
  const { term } = usePadWords();
  const speed = pointingSpeed(mode);
  // null: open by itself when the numbers are not one of the steps.
  const [showExact, setShowExact] = useState<boolean | null>(null);
  const exactOpen = showExact ?? !speed?.exact;
  // Held speed keys scale the pointer only: said only where the pad moves it.
  const keysNote = speed !== null && pointingMotion(mode) === "pointer";
  const info = useInfo(term("pad.aboutSpeedKeys"), term("pad.speedKeys"));
  const word = speed === null ? term("pad.speedOff") : speed.exact ? SPEED_WORDS[speed.step] : term("pad.speedAbout", { speed: SPEED_WORDS[speed.step].toLowerCase() });

  return (
    <div className="flex flex-col gap-2" data-testid="pad-speed-field">
      <div className="flex min-h-8 items-center gap-1">
        <SectionLabel>Speed</SectionLabel>
        {keysNote && info.button}
        <span data-testid="pad-speed-word" className="ml-auto text-body font-semibold text-ink">
          {word}
        </span>
      </div>
      {keysNote && info.note}
      {speed !== null && (
        <>
          <input
            data-testid="pad-speed"
            aria-label="Speed"
            aria-valuetext={word}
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
            <span>{term("pad.faster")}</span>
          </div>
        </>
      )}
      <button
        type="button"
        data-testid="pad-exact-toggle"
        aria-expanded={exactOpen}
        onClick={() => setShowExact(!exactOpen)}
        className="flex min-h-8 cursor-pointer items-center gap-1 self-start text-small font-semibold text-mute hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className={cx("size-4 transition-transform duration-120", exactOpen && "rotate-90")} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
        {term("pad.exact")}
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
    </div>
  );
}
