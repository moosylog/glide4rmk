// The Lights panel's Effects tab: the effect over the whole board as cards, the
// second effect on top with its own settings, closed until opened, RGB Studio
// and the background. The switch and settings are EffectControls.tsx, which the
// panel puts at its left, or gives here to go above the cards.

import type { ReactNode } from "react";
import { canHideBelow, isHueSetting } from "../../model/lighting/effect-kinds";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { Button } from "../shared/kit";
import { EffectGallery } from "../properties/EffectGallery";
import { EffectOwnHeading, EffectParam, StudioLine } from "../properties/EffectParts";
import { useStudioLine } from "../properties/use-studio-line";
import { openProperties } from "../properties/store";
import type { EffectsDraft, ParamBlock } from "../properties/useEffectsDraft";
import { useTerms } from "../shared/terms";
import { useCapabilities } from "../shared/use-capabilities";
import { BackgroundPanel } from "./BackgroundPanel";
import { useWorkbench } from "../shared/state";
import { lightingStateOf } from "../../workbench/wanted";

/** The second effect's own settings; its hue is its "Color". */
function SecondSettings({ fx, block }: { fx: EffectsDraft; block: ParamBlock }) {
  const term = useTerms();
  const hue = block.items.findIndex(isHueSetting);
  return (
    <fieldset disabled={!fx.on} className={fx.on ? "flex max-w-sm min-w-0 flex-col gap-2" : "flex max-w-sm min-w-0 flex-col gap-2 opacity-50"}>
      <EffectOwnHeading fx={fx} block={block} />
      {block.items.map((param, index) => (
        <EffectParam key={param.name} fx={fx} block={block} index={index} label={index === hue ? term("lights.effectColor") : undefined} wide />
      ))}
    </fieldset>
  );
}

export function LightsEffectsTab({ fx, controls }: { fx: EffectsDraft; controls?: ReactNode }) {
  const term = useTerms();
  const { draft } = fx;
  // With the lights off, no effect plays, on the board or on the cards.
  const dark = lightingStateOf(useWorkbench().state)?.output_enabled === false;
  const capabilities = useCapabilities();
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  // The same effect in both slots has one set of settings, the first's.
  const secondOwn = second === draft?.effect ? undefined : fx.blocks.find((block) => block.effect === second);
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
  const hides = second !== undefined && second !== draft.effect && canHideBelow(fx.effects[second] ?? "");
  const missingCustom = fx.effects.includes(PROGRAM_EFFECT) ? undefined : { onStudio: () => openProperties("studio") };

  return (
    <div className="flex flex-col gap-3">
      {controls && <div className="flex w-full max-w-sm flex-col">{controls}</div>}
      {/* The cards stay pickable while the effects are off: a pick switches them on. */}
      <EffectGallery play={{ palette: draft.palette, speed: draft.speed, off: dark }} label={term("rgb.effect")} names={fx.effects} value={fx.on ? draft.effect : undefined} onPick={fx.pickEffect} empty={{ name: "None", onPick: () => fx.pickEffect(undefined) }} missingCustom={missingCustom} />
      {fx.hasOverlaySlot && (
        <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-second-effect>
          <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.overlayNamed", { effect: fx.effectName(second) })}</summary>
          <div className="mt-2 flex flex-col gap-3">
            {secondOwn && <SecondSettings fx={fx} block={secondOwn} />}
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
      {studio}
      {background}
    </div>
  );
}
