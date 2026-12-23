// The Lights panel's Effects tab: the effect over the whole board, its colours
// and speed; the second effect on top, closed until opened; each effect's own
// settings, RGB Studio and the background.

import { canHideBelow } from "../../model/lighting/effect-kinds";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { Button, SectionLabel } from "../kit";
import { BigSwitch } from "../properties/BigSwitch";
import { EffectGallery } from "../properties/EffectGallery";
import { EffectSettings, PaletteSelect, StudioLine } from "../properties/EffectParts";
import { useStudioLine } from "../properties/use-studio-line";
import { openProperties } from "../properties/store";
import type { EffectsDraft } from "../properties/useEffectsDraft";
import { useTerms } from "../terms";
import { useCapabilities } from "../use-capabilities";
import { BackgroundPanel } from "./BackgroundPanel";
import { Slider } from "./Slider";
import { useWorkbench } from "../state";
import { lightingStateOf } from "../../workbench/wanted";

/** A firmware setting that picks a color, by its advertised name ("Rain hue"). */
const isHue = (param: { name: string }) => /\bhue$/i.test(param.name);

export function LightsEffectsTab({ fx }: { fx: EffectsDraft }) {
  const term = useTerms();
  const { draft, setDraft } = fx;
  // With the lights off, no effect plays, on the board or on the cards.
  const dark = lightingStateOf(useWorkbench().state)?.output_enabled === false;
  const capabilities = useCapabilities();
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  const studioShown = useStudioLine([draft?.effect, second]);
  const studio = capabilities.has("lighting.program") && !studioShown && (
    <Button variant="outline" className="self-start px-2.5 py-1 text-small" onClick={() => openProperties("studio")}>
      {term("rgb.openStudio")} →
    </Button>
  );
  const background = capabilities.has("lighting.state") && (
    <div className="border-t border-line-soft pt-4" data-background>
      <BackgroundPanel />
    </div>
  );
  if (!draft) {
    return (
      <div className="flex flex-col gap-3">
        {studio}
        {background}
      </div>
    );
  }
  const running = second === undefined ? fx.effectName(draft.effect) : `${fx.effectName(draft.effect)} + ${fx.effectName(second)}`;
  const hides = second !== undefined && second !== draft.effect && canHideBelow(fx.effects[second] ?? "");
  const missingCustom = fx.effects.includes(PROGRAM_EFFECT) ? undefined : { onStudio: () => openProperties("studio") };

  return (
    <div className="flex flex-col gap-3">
      <BigSwitch name={term("rgb.effect")} state={fx.on ? running : term("state.off")} on={fx.on} onChange={fx.setOn} />
      <fieldset disabled={!fx.on} className={fx.on ? "min-w-0" : "min-w-0 opacity-50"}>
        {/* Two columns when the tab has room for both, whatever the screen's width. */}
        <div className="@container">
          <div className="grid gap-x-6 gap-y-2 @md:grid-cols-2">
            {fx.palettes.length > 0 && <PaletteSelect names={fx.palettes} value={draft.palette} onChange={(palette) => setDraft({ ...draft, palette })} />}
            <Slider label="Speed" percent value={draft.speed} onChange={(speed) => fx.slide({ ...draft, speed })} onRelease={(speed) => setDraft({ ...draft, speed })} />
          </div>
        </div>
      </fieldset>
      {/* The cards stay pickable while the effects are off: a pick switches them on. */}
        {/* A running effect with a hue of its own says so here: the palette alone does not color it. */}
        {fx.blocks.map((block) =>
          block.items.some(isHue) ? (
            <div key={block.effect} className="flex flex-col gap-2">
              <p className="text-small text-mute">{term("lights.ownColor", { effect: fx.effectName(block.effect) })}</p>
              {block.items.map((param, index) =>
                isHue(param) ? (
                  <Slider
                    key={param.name}
                    label={param.name}
                    min={param.min}
                    max={param.max}
                    value={block.values[index]}
                    onChange={(value) => fx.slideParam(block.effect, index, value)}
                    onRelease={(value) => fx.setParam(block.effect, index, value)}
                  />
                ) : null,
              )}
            </div>
          ) : null,
        )}
        <EffectGallery play={{ palette: draft.palette, speed: draft.speed, off: dark }} label={term("rgb.effect")} names={fx.effects} value={fx.on ? draft.effect : undefined} onPick={fx.pickEffect} empty={{ name: "None", onPick: () => fx.pickEffect(undefined) }} missingCustom={missingCustom} />
        {fx.hasOverlaySlot && (
          <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-second-effect>
            <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.overlay")}</summary>
            <div className="mt-2">
              <EffectGallery
                play={{ palette: draft.palette, speed: draft.speed, off: dark }}
                label={term("rgb.overlayLine")}
                names={fx.effects}
                value={fx.overlayDraft}
                onPick={fx.pickSecond}
                empty={{ name: "None", onPick: () => fx.pickSecond(undefined) }}
              />
            </div>
          </details>
        )}
        {hides && (
          <p className="text-small text-warn" data-effect-hides>
            {term("rgb.hides", { second: fx.effectName(second), first: fx.effectName(draft.effect) })}
          </p>
        )}
        <StudioLine picked={[draft.effect, second]} />
      <fieldset disabled={!fx.on} className={fx.on ? "flex min-w-0 flex-col gap-3" : "flex min-w-0 flex-col gap-3 opacity-50"}>
        <SectionLabel>{term("lights.effectSettings")}</SectionLabel>
        <Slider label={term("lights.effectBrightness")} percent min={1} value={draft.value} onChange={(value) => fx.slide({ ...draft, value })} onRelease={(value) => setDraft({ ...draft, value })} />
        <EffectSettings fx={fx} />
      </fieldset>
      {studio}
      {background}
    </div>
  );
}
