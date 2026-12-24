// The fields under a chosen light: a colour and its effect, at a named speed
// or (Custom) with its timing in numbers. Every colour is the same ColorChoice.
// Used by Light colors and by a status light rule.

import { useState, type ReactNode } from "react";
import type { LightingRgb8 } from "../../model/lighting-types";
import { SPEEDS, speedOf, speedTiming, type KeyLight, type Speed } from "../../model/lighting/key-light";
import type { EffectKind } from "../../model/lighting/effect";
import { ColorChoice } from "../lighting/ColorChoice";
import { EffectTimingFields } from "../lighting/EffectEditor";
import { cx } from "../cx";
import type { KeyLights } from "./useKeyLights";
import { useTerms } from "../terms";

const EFFECTS: Array<{ id: EffectKind; label: string }> = [
  { id: "Solid", label: "Steady" },
  { id: "Blink", label: "Blink" },
  { id: "Breathe", label: "Breathe" },
];
const SPEED_CHOICES: Array<{ id: Speed | "custom"; label: string }> = [
  { id: SPEEDS.fast, label: "Fast" },
  { id: SPEEDS.normal, label: "Normal" },
  { id: SPEEDS.slow, label: "Slow" },
  { id: "custom", label: "Custom" },
];
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <span className="w-20 shrink-0 pt-0.5 text-body text-mute">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Segments<T extends string | number>({ options, value, onPick }: {
  options: Array<{ id: T; label: string }>;
  value: T | null;
  onPick: (id: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap rounded-lg border border-line-strong p-0.5">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onPick(option.id)}
          className={cx(
            "cursor-pointer rounded-md px-3 py-1 text-body font-semibold transition-colors",
            value === option.id ? "bg-hover text-ink" : "text-mute hover:text-ink",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function KeyLightFields({ light, lights, onChange, onTyping }: {
  light: Extract<KeyLight, { kind: "color" }>;
  lights: KeyLights;
  /** Gives the keys `light`; false, or a promise of false, when that was refused. */
  onChange: (light: KeyLight) => unknown;
  /** A timing number as it is typed, before it settles. */
  onTyping?: (light: KeyLight) => void;
}) {
  // Custom was picked, or a number typed, for these keys (the tab mounts the
  // fields afresh for each): the numbers stay open even while they match a named speed.
  const [numbers, setNumbers] = useState(false);
  const term = useTerms();
  const color = (value: LightingRgb8 | null, pick: (next: LightingRgb8 | null) => void) => (
    <ColorChoice value={value} onPick={pick} used={lights.yours} usage={lights.usage} onRecolor={lights.recolor} />
  );
  const animated = light.effect !== "Solid";
  const speed = speedOf(light.effect, light.timing);
  const custom = numbers || speed === null;
  return (
      <>
        <Field label={term("keyLight.color")}>{color(light.color, (next) => next && onChange({ ...light, color: next }))}</Field>
        <Field label={term("rgb.effect")}>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Segments options={EFFECTS} value={light.effect} onPick={(effect) => onChange({ ...light, effect })} />
              {animated && (
                <Segments
                  options={SPEED_CHOICES}
                  value={custom ? "custom" : speed}
                  onPick={(id) => {
                    setNumbers(id === "custom");
                    if (id !== "custom") onChange({ ...light, timing: speedTiming(id) });
                  }}
                />
              )}
            </div>
            {animated && custom && (
              <div className="flex max-w-52 flex-col gap-1.5">
                <EffectTimingFields
                  kind={light.effect}
                  timing={light.timing}
                  onTiming={(timing) => {
                    setNumbers(true);
                    return onChange({ ...light, timing });
                  }}
                  onTyping={(timing) => {
                    setNumbers(true);
                    onTyping?.({ ...light, timing });
                  }}
                />
              </div>
            )}
          </div>
        </Field>
      </>
    );
}
