// The Lights panel's All tab: the effect over the whole board, its colours and
// speed. With a second effect set (under Advanced) the switch names both.

import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { BigSwitch } from "../properties/BigSwitch";
import { EffectGallery } from "../properties/EffectGallery";
import { PaletteSelect, StudioLine } from "../properties/EffectParts";
import { openProperties } from "../properties/store";
import type { EffectsDraft } from "../properties/useEffectsDraft";
import { useTerms } from "../terms";
import { Slider } from "./Slider";
import { useWorkbench } from "../state";
import { lightingStateOf } from "../../workbench/wanted";

export function LightsAllTab({ fx }: { fx: EffectsDraft }) {
  const term = useTerms();
  const { draft, setDraft } = fx;
  // With the lights off, no effect plays, on the board or on the cards.
  const dark = lightingStateOf(useWorkbench().state)?.output_enabled === false;
  if (!draft) return null;
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  const running = second === undefined ? fx.effectName(draft.effect) : `${fx.effectName(draft.effect)} + ${fx.effectName(second)}`;
  const missingCustom = fx.effects.includes(PROGRAM_EFFECT) ? undefined : { onStudio: () => openProperties("studio") };

  return (
    <div className="flex flex-col gap-3">
      <BigSwitch name={term("rgb.effect")} state={fx.on ? running : term("state.off")} on={fx.on} onChange={fx.setOn} />
      <fieldset disabled={!fx.on} className={fx.on ? "flex min-w-0 flex-col gap-3" : "flex min-w-0 flex-col gap-3 opacity-50"}>
        {/* Two columns when the tab has room for both, whatever the screen's width. */}
        <div className="@container">
          <div className="grid gap-x-6 gap-y-2 @md:grid-cols-2">
            {fx.palettes.length > 0 && <PaletteSelect names={fx.palettes} value={draft.palette} onChange={(palette) => setDraft({ ...draft, palette })} />}
            <Slider label="Speed" value={draft.speed} onChange={(speed) => fx.slide({ ...draft, speed })} onRelease={(speed) => setDraft({ ...draft, speed })} />
          </div>
        </div>
        <EffectGallery play={{ palette: draft.palette, speed: draft.speed, off: !fx.on || dark }} label={term("rgb.effect")} names={fx.effects} value={draft.effect} onPick={(effect) => setDraft({ ...draft, effect })} missingCustom={missingCustom} />
        <StudioLine picked={[draft.effect]} />
      </fieldset>
    </div>
  );
}
