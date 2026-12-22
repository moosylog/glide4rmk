// The Lights panel's Key tab: a few colours, and "…" for any other; how a
// colour shows (steady, blink, breathe); Off; No colour; what the key shows of
// the keyboard's state (Caps Lock, the battery …); Paint and Select; and one line on why the key looks as it does. With several keys selected a choice
// gives them all the same light, as one change and one undo step.

import { useState } from "react";
import type { LightingRgb8 } from "../../model/lighting-types";
import { LED_PRESETS, rgbToHex } from "../../model/lighting/color";
import { DEFAULT_TIMING, type EffectKind } from "../../model/lighting/effect";
import { sameLight, SPEEDS, speedOf, speedTiming, type KeyLight } from "../../model/lighting/key-light";
import { ledsOf, selectedKeys } from "../../model/key-selection";
import { useLightView, lightView } from "../keymap/lightView";
import { KeyLightFields, StatusShows } from "../keymap/KeyLightFields";
import { PaintTools } from "../keymap/PaintTools";
import { useKeyLights } from "../keymap/useKeyLights";
import { useTryOut } from "../keymap/useTryOut";
import { WhyLit } from "../keymap/WhyLit";
import { Button, Segmented } from "../kit";
import { showToast } from "../messages/store";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { ColorChoice, Swatch } from "./ColorChoice";

const EFFECTS = [
  { value: "Solid", label: "Steady" },
  { value: "Blink", label: "Blink" },
  { value: "Breathe", label: "Breathe" },
] as const;
const SPEED_CHOICES = [
  { value: String(SPEEDS.fast), label: "Fast" },
  { value: String(SPEEDS.normal), label: "Normal" },
  { value: String(SPEEDS.slow), label: "Slow" },
];

export function LightsKeyTab({ ledId }: { ledId: number | undefined }) {
  const { bundle, state } = useWorkbench();
  const term = useTerms();
  const view = useLightView();
  const lights = useKeyLights();
  const tryOut = useTryOut();
  const [more, setMore] = useState(false);

  const keys = selectedKeys(state.view.selection);
  const leds = keys.length > 1 ? ledsOf(bundle.model.keys, keys) : ledId === undefined ? [] : [ledId];
  const lead = ledId ?? leds.at(-1);
  const current: KeyLight = view.brush ?? (lead === undefined ? { kind: "below" } : lights.lightOf(lead));
  const colour = current.kind === "color" ? current : null;
  const status = current.kind !== "color" && current.kind !== "off" && current.kind !== "below" ? current : null;
  // A bar is several keys; a brush is one light, given to one key after another.
  const count = view.brush ? 1 : leds.length;
  // "…" opens every field; a timing of its own has no named speed, so it opens them too.
  const full = colour !== null && (more || (colour.effect !== "Solid" && speedOf(colour.effect, colour.timing) === null));

  if (!lights.writable) return <p className="text-small text-mute">{term("lights.readOnly")}</p>;

  const choose = async (light: KeyLight) => {
    if (view.brush) return lightView.setBrush(light);
    if (!leds.some((led) => !sameLight(light, lights.lightOf(led)))) return;
    const result = await lights.set(light, leds);
    if (!result.ok && !result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
  };
  const paint = (color: LightingRgb8) =>
    void choose({ kind: "color", color, effect: colour?.effect ?? "Solid", timing: colour?.timing ?? DEFAULT_TIMING });
  const unusable = leds.length === 0 && !view.brush;
  const chosen = (kind: KeyLight["kind"]) => !unusable && current.kind === kind;
  const hint = view.brush ? "lights.paintHint" : view.selecting ? "lights.selectHint" : unusable ? (keys.length ? "lights.noLed" : "lights.pickKey") : null;

  return (
    <div className="flex flex-col gap-3" data-lights-key>
      <div className="flex flex-wrap items-center gap-2">
        <PaintTools light={current.kind !== "below" ? current : { kind: "color", color: LED_PRESETS[0], effect: "Solid", timing: DEFAULT_TIMING }} />
        {hint && <span className="text-small text-accent">{term(hint)}</span>}
        {tryOut.on && <span className="text-small text-warn">{term("lights.tryingOut")}</span>}
      </div>
      <fieldset disabled={unusable} className={unusable ? "flex min-w-0 flex-col gap-3 opacity-50" : "flex min-w-0 flex-col gap-3"}>
        {full ? (
          <KeyLightFields key={`${state.view.uiLayer}:${leds.join()}`} light={colour} lights={lights} keys={1} onChange={choose} onTyping={view.brush ? lightView.setBrush : undefined} />
        ) : more ? (
          <ColorChoice value={colour?.color ?? null} onPick={(color) => color && paint(color)} used={lights.yours} usage={lights.usage} onRecolor={lights.recolor} />
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            {LED_PRESETS.map((color) => (
              <Swatch
                key={rgbToHex(color)}
                color={color}
                title={rgbToHex(color).toUpperCase()}
                chosen={colour !== null && rgbToHex(colour.color) === rgbToHex(color)}
                onPick={() => paint(color)}
              />
            ))}
            <Button variant="outline" className="px-2 py-0 text-small" title={term("lights.moreColours")} aria-label={term("lights.moreColours")} onClick={() => setMore(true)}>
              …
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {colour && !full && (
            <Segmented size="sm" layout="fit" items={EFFECTS} value={colour.effect} onChange={(effect: EffectKind) => void choose({ ...colour, effect })} />
          )}
          {colour && !full && colour.effect !== "Solid" && (
            <Segmented
              size="sm"
              layout="fit"
              items={SPEED_CHOICES}
              value={String(speedOf(colour.effect, colour.timing))}
              onChange={(speed) => void choose({ ...colour, timing: speedTiming(Number(speed) as (typeof SPEEDS)[keyof typeof SPEEDS]) })}
            />
          )}
          <Button variant={chosen("off") ? "primary" : "outline"} aria-pressed={chosen("off")} className="px-2.5 py-1 text-small" onClick={() => void choose({ kind: "off" })}>
            {term("keyLight.off")}
          </Button>
          <Button variant={chosen("below") ? "primary" : "outline"} aria-pressed={chosen("below")} className="px-2.5 py-1 text-small" disabled={tryOut.on} onClick={() => void choose({ kind: "below" })}>
            {term("keyLight.below")}
          </Button>
        </div>
        {lights.statusLights && !tryOut.on && (status ? (
          <KeyLightFields
            key={`status:${state.view.uiLayer}:${leds.join()}`}
            light={status}
            lights={lights}
            keys={count}
            onChange={choose}
            onTyping={view.brush ? lightView.setBrush : undefined}
          />
        ) : (
          <StatusShows light={null} lights={lights} keys={count} onChange={choose} />
        ))}
      </fieldset>
      {lead !== undefined && keys.length <= 1 && <WhyLit led={lead} layer={state.view.uiLayer} brief />}
    </div>
  );
}
