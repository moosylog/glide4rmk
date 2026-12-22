// The Lights panel's Advanced tab: the second effect on top, each effect's own
// settings, RGB Studio, Try out, each layer's lights (copy, clear, limits),
// the status light rules, what the firmware lights on its own, and the background.

import { canHideBelow } from "../../model/lighting/effect-kinds";
import { layerName } from "../layer-names";
import { TryOutPanel, TryOutSwitch } from "../keymap/TryOut";
import { useTryOut } from "../keymap/useTryOut";
import { Button, SectionLabel } from "../kit";
import { EffectGallery } from "../properties/EffectGallery";
import { EffectSettings, StudioLine } from "../properties/EffectParts";
import { LayerLightsSection } from "../properties/LayerLightsSection";
import { openProperties } from "../properties/store";
import type { EffectsDraft } from "../properties/useEffectsDraft";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useCapabilities } from "../use-capabilities";
import { layerMetadataOf, lightingStateOf } from "../../workbench/wanted";
import { BackgroundPanel } from "./BackgroundPanel";
import { Slider } from "./Slider";
import { ConditionalRulesPanel } from "./ConditionalRulesPanel";
import { FirmwareRulesPanel } from "./FirmwareRulesPanel";

export function LightsAdvancedTab({ fx }: { fx: EffectsDraft }) {
  const { state } = useWorkbench();
  const term = useTerms();
  const capabilities = useCapabilities();
  const tryOut = useTryOut();
  const { draft, setDraft } = fx;
  const layer = state.view.uiLayer;
  const second = fx.hasOverlaySlot ? fx.overlayDraft : undefined;
  const hides = draft !== null && second !== undefined && second !== draft.effect && canHideBelow(fx.effects[second] ?? "");

  return (
    <div className="flex flex-col gap-4" data-lights-advanced>
      {draft && (
        <fieldset disabled={!fx.on} className={fx.on ? "flex min-w-0 flex-col gap-3" : "flex min-w-0 flex-col gap-3 opacity-50"}>
          {fx.hasOverlaySlot && (
            <EffectGallery
              play={{ palette: draft.palette, speed: draft.speed, off: !fx.on || lightingStateOf(state)?.output_enabled === false }}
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
          <StudioLine picked={[second]} />
          <SectionLabel>{term("lights.effectSettings")}</SectionLabel>
          <Slider label={term("lights.effectBrightness")} percent min={1} value={draft.value} onChange={(value) => fx.slide({ ...draft, value })} onRelease={(value) => setDraft({ ...draft, value })} />
          <EffectSettings fx={fx} />
        </fieldset>
      )}
      {capabilities.has("lighting.program") && (
        <Button variant="outline" className="self-start px-2.5 py-1 text-small" onClick={() => openProperties("studio")}>
          {term("rgb.openStudio")} →
        </Button>
      )}
      {tryOut.offered && <TryOutSwitch tryOut={tryOut} />}
      {tryOut.on && <TryOutPanel tryOut={tryOut} layer={layer} name={layerName(layerMetadataOf(state), layer)} />}
      <LayerLightsSection />
      {capabilities.has("lighting.rules") && (
        <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-rules>
          <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.statusRules")}</summary>
          <div className="mt-2">
            <ConditionalRulesPanel />
          </div>
        </details>
      )}
      {capabilities.has("lighting.compiled") && <FirmwareRulesPanel />}
      {capabilities.has("lighting.state") && (
        <div className="border-t border-line-soft pt-4" data-background>
          <BackgroundPanel />
        </div>
      )}
    </div>
  );
}
