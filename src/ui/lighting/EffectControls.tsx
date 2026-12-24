// The effects' settings (ADR 0120): the Effects switch, the palette and speed
// both effects share, the first effect's color, and under "More settings" the
// brightness of both and the first effect's other settings. In the Lights
// panel's left column, or above the cards where the panel is stacked. The
// second effect's own settings are with its cards (LightsEffectsTab.tsx).

import { BigSwitch } from "../properties/BigSwitch";
import { isHueSetting } from "../../model/lighting/effect-kinds";
import { EffectOwnHeading, EffectParam, PaletteSelect } from "../properties/EffectParts";
import type { EffectsDraft } from "../properties/useEffectsDraft";
import { useTerms } from "../shared/terms";
import { cx } from "../shared/cx";
import { Slider } from "./Slider";

export function EffectControls({ fx }: { fx: EffectsDraft }) {
  const term = useTerms();
  const { draft, setDraft } = fx;
  if (!draft) return null;
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  const running = second === undefined ? fx.effectName(draft.effect) : `${fx.effectName(draft.effect)} + ${fx.effectName(second)}`;
  const first = fx.blocks.find((block) => block.effect === draft.effect);
  // The hue is what picks the effect's color; it shows once, up here.
  const hue = first ? first.items.findIndex(isHueSetting) : -1;
  const others = first ? first.items.map((_, index) => index).filter((index) => index !== hue) : [];
  const off = fx.on ? undefined : "opacity-50";

  return (
    <div className="flex flex-col gap-2" data-effect-controls>
      <BigSwitch compact name={term("lights.effects")} state={fx.on ? running : term("state.off")} on={fx.on} onChange={fx.setOn} />
      <fieldset disabled={!fx.on} className={cx("flex min-w-0 flex-col gap-2", off)}>
        {fx.palettes.length > 0 && <PaletteSelect names={fx.palettes} value={draft.palette} onChange={(palette) => setDraft({ ...draft, palette })} />}
        <Slider label="Speed" percent value={draft.speed} onChange={(speed) => fx.slide({ ...draft, speed })} onRelease={(speed) => setDraft({ ...draft, speed })} />
        {first && (
          <>
            <EffectOwnHeading fx={fx} block={first} />
            {hue >= 0 && <EffectParam fx={fx} block={first} index={hue} label={term("lights.effectColor")} />}
          </>
        )}
        <details className="border-t border-line-soft pt-2" data-more-settings>
          <summary className="cursor-pointer text-small font-semibold text-mute">{term("lights.moreSettings")}</summary>
          <div className="mt-2 flex flex-col gap-2">
            <Slider label={term("lights.effectBrightness")} wide percent min={1} value={draft.value} onChange={(value) => fx.slide({ ...draft, value })} onRelease={(value) => setDraft({ ...draft, value })} />
            {first && others.length > 0 && (
              <>
                <span className="text-small text-faint">{term("lights.only", { effect: fx.effectName(first.effect) })}</span>
                {others.map((index) => (
                  <EffectParam key={index} fx={fx} block={first} index={index} wide />
                ))}
              </>
            )}
          </div>
        </details>
      </fieldset>
    </div>
  );
}
