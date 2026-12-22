// The Lights panel's Key colors tab: a few colours, and "…" for any other; how a
// colour shows (steady, blink, breathe); Off; No colour; Paint and Select; and
// one line on why the key looks as it does. Under it (LightsLayerTools) Try out
// and each layer's lights (copy, clear, how layers light).

import { useState } from "react";
import type { LightingRgb8 } from "../../model/lighting-types";
import { LED_PRESETS, rgbToHex } from "../../model/lighting/color";
import { DEFAULT_TIMING, type EffectKind } from "../../model/lighting/effect";
import { SPEEDS, speedOf, speedTiming, type KeyLight } from "../../model/lighting/key-light";
import { layerName } from "../layer-names";
import { KeyLightFields } from "../keymap/KeyLightFields";
import { PaintTools } from "../keymap/PaintTools";
import { TryOutPanel, TryOutSwitch } from "../keymap/TryOut";
import { useLightChoice } from "../keymap/useLightChoice";
import { useTryOut } from "../keymap/useTryOut";
import { WhyLit } from "../keymap/WhyLit";
import { Button, Segmented } from "../kit";
import { LayerLightsSection } from "../properties/LayerLightsSection";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { layerMetadataOf } from "../../workbench/wanted";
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

/** Under the colours: Try out, and each layer's lights. */
export function LightsLayerTools() {
  const { state } = useWorkbench();
  const tryOut = useTryOut();
  const layer = state.view.uiLayer;
  return (
    <>
      {tryOut.offered && <TryOutSwitch tryOut={tryOut} />}
      {tryOut.on && <TryOutPanel tryOut={tryOut} layer={layer} name={layerName(layerMetadataOf(state), layer)} />}
      <LayerLightsSection />
    </>
  );
}

export function LightsKeyTab({ ledId }: { ledId: number | undefined }) {
  const { state } = useWorkbench();
  const term = useTerms();
  const tryOut = useTryOut();
  const [more, setMore] = useState(false);
  const { lights, keys, leds, lead, current, unusable, hint, choose, onTyping } = useLightChoice(ledId);

  const colour = current.kind === "color" ? current : null;
  // "…" opens every field; a timing of its own has no named speed, so it opens them too.
  const full = colour !== null && (more || (colour.effect !== "Solid" && speedOf(colour.effect, colour.timing) === null));

  if (!lights.writable) return <p className="text-small text-mute" data-lights-key>{term("lights.readOnly")}</p>;

  const paint = (color: LightingRgb8) =>
    void choose({ kind: "color", color, effect: colour?.effect ?? "Solid", timing: colour?.timing ?? DEFAULT_TIMING });
  const chosen = (kind: KeyLight["kind"]) => !unusable && current.kind === kind;

  return (
    <div className="flex flex-col gap-3" data-lights-key>
      <div className="flex flex-wrap items-center gap-2">
        <PaintTools light={current.kind === "color" || current.kind === "off" ? current : { kind: "color", color: LED_PRESETS[0], effect: "Solid", timing: DEFAULT_TIMING }} />
        {hint && <span className="text-small text-accent">{term(hint)}</span>}
        {tryOut.on && <span className="text-small text-warn">{term("lights.tryingOut")}</span>}
      </div>
      <fieldset disabled={unusable} className={unusable ? "flex min-w-0 flex-col gap-3 opacity-50" : "flex min-w-0 flex-col gap-3"}>
        {full ? (
          <KeyLightFields key={`${state.view.uiLayer}:${leds.join()}`} light={colour} lights={lights} keys={1} onChange={choose} onTyping={onTyping} />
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
          <Button variant={chosen("off") ? "primary" : "outline"} aria-pressed={chosen("off")} className="px-2.5 py-1 text-small" title={term("keyLight.offTip")} onClick={() => void choose({ kind: "off" })}>
            {term("keyLight.off")}
          </Button>
          <Button variant={chosen("below") ? "primary" : "outline"} aria-pressed={chosen("below")} className="px-2.5 py-1 text-small" title={term("keyLight.belowTip")} disabled={tryOut.on} onClick={() => void choose({ kind: "below" })}>
            {term("keyLight.below")}
          </Button>
        </div>
      </fieldset>
      {lead !== undefined && keys.length <= 1 && <WhyLit led={lead} layer={state.view.uiLayer} brief />}
    </div>
  );
}
