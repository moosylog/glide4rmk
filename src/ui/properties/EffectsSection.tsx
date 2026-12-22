// Layout properties' RGB Effects tab (ADR 0016, 0068): the firmware's effects
// across the keyboard, and the background under every key's light. One big
// Effects switch (the Lights switch is the RGB Overview's), then the effect
// (and the effect on top, with None, where the firmware has a second slot)
// picked from a gallery of cards, then palette, brightness, speed and the
// picked effects' own settings, applied in one go; when the effect is the one
// RGB Studio's Run loaded, a line says so. Below, the background, applied on
// its own (BackgroundPanel).

import { useApplyLabel } from "../draft/useApplyLabel";
import { ApplyBar, ErrorBanner, cx } from "../kit";
import { BackgroundPanel, Slider } from "../lighting/BackgroundPanel";
import { useCapabilities } from "../use-capabilities";
import { openProperties } from "./store";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { canHideBelow } from "../../model/lighting/effect-kinds";
import { BigSwitch } from "./BigSwitch";
import { useTerms } from "../terms";
import { EffectGallery } from "./EffectGallery";
import { useEffectsDraft } from "./useEffectsDraft";
import { EffectSettings, PaletteSelect, StudioLine } from "./EffectParts";

export function EffectsSection() {
  const capabilities = useCapabilities();
  const effects = capabilities.has("lighting.extension");
  const background = capabilities.has("lighting.state");
  if (!effects && !background) return null;
  return (
    <div className="flex flex-col gap-4">
      {effects && <EffectsPanel />}
      {background && (
        <div className={cx(effects && "border-t border-line-soft pt-4")} data-background>
          <BackgroundPanel />
        </div>
      )}
    </div>
  );
}

function EffectsPanel() {
  const fx = useEffectsDraft();
  const term = useTerms();
  const applyLabel = useApplyLabel("controls");
  const { draft, setDraft } = fx;
  if (!draft) return null;
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  const running = second === undefined ? fx.effectName(draft.effect) : `${fx.effectName(draft.effect)} + ${fx.effectName(second)}`;
  const hides = second !== undefined && second !== draft.effect && canHideBelow(fx.effects[second] ?? "");
  const missingCustom = fx.effects.includes(PROGRAM_EFFECT) ? undefined : { onStudio: () => openProperties("studio") };

  return (
    <div className="flex flex-col gap-4">
      <BigSwitch name="Effects" state={fx.on ? running : term("state.off")} on={fx.on} onChange={fx.setOn} />

      <fieldset disabled={!fx.on} className={cx("flex min-w-0 flex-col gap-3", !fx.on && "opacity-50")}>
        <EffectGallery label={term("rgb.effect")} names={fx.effects} value={draft.effect} onPick={(effect) => setDraft({ ...draft, effect })} missingCustom={missingCustom} />
        <StudioLine picked={[draft.effect, second]} />
        {fx.hasOverlaySlot && (
          <EffectGallery
            label={term("rgb.overlay")}
            names={fx.effects}
            value={fx.overlayDraft}
            onPick={fx.setOverlayDraft}
            empty={{ name: "None", onPick: () => fx.setOverlayDraft(undefined) }}
          />
        )}
        {hides && (
          <p className="text-small text-warn" data-effect-hides>
            {term("rgb.hides", { second: fx.effectName(second), first: fx.effectName(draft.effect) })}
          </p>
        )}
        <div className="flex flex-col gap-2">
          {fx.palettes.length > 0 && (
            <PaletteSelect names={fx.palettes} value={draft.palette} onChange={(palette) => setDraft({ ...draft, palette })} />
          )}
          <Slider label="Bright" min={1} value={draft.value} onChange={(value) => setDraft({ ...draft, value })} />
          <Slider label="Speed" value={draft.speed} onChange={(speed) => setDraft({ ...draft, speed })} />
        </div>
        <EffectSettings fx={fx} />
      </fieldset>

      {fx.error && <ErrorBanner message={fx.error} />}
      {fx.dirty && (
        <ApplyBar
          compact
          busy={fx.busy}
          apply={{ label: applyLabel, disabled: fx.busy, onClick: () => void fx.apply() }}
          discard={{ label: term("lighting.revert"), onClick: fx.revert }}
        />
      )}
    </div>
  );
}
