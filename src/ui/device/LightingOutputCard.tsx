// What the lights are set to do, as the keyboard reports it: brightness,
// background, how layers' lights combine, the output rule and its board keys.

import { layersInMask } from "../../model/lighting/wake-layers";
import { cssEmissiveRgb, hsvToRgb } from "../../model/lighting/color";
import { extensionOf, lightingStateOf, outputModeOf, scenePolicyOf } from "../../workbench/wanted";
import { layerRef } from "../shared/labels";
import { effectLabel } from "../lighting/effectLabel";
import { Panel, Row, SectionLabel } from "../shared/kit";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useTextContext } from "../shared/useKeyText";

const RULE = { AlwaysOn: "output.always", AlwaysOff: "output.never", PoweredOnly: "output.poweredOnly" } as const;
const SCOPE = { Local: "output.scopeOwn", Authority: "output.scopeMain" } as const;
const BACKGROUND = { Solid: "output.solid", Breathe: "output.breathe" } as const;

/** Wire HSV (0–255 each) → CSS color. */
const wireHsvCss = (hue: number, saturation: number, value: number) =>
  cssEmissiveRgb(hsvToRgb({ h: (hue / 255) * 360, s: saturation / 255, v: value / 255 }));

export function LightingOutputCard() {
  const { bundle, state } = useWorkbench();
  const term = useTerms();
  const names = useTextContext().names;
  const lighting = lightingStateOf(state);
  if (!lighting) return null;
  const output = outputModeOf(state);
  const extension = extensionOf(state);
  const reports = state.reports.lighting;
  const own = scenePolicyOf(state);
  const background = lighting.background;
  const on = output?.effective_enabled ?? lighting.output_enabled;
  const policy = (value: string) => term(value === "ActiveStack" ? "output.stack" : "output.effective");
  const wake = output ? layersInMask(output.wake_layers, bundle.caps.num_layers) : [];
  const toggle = reports.controls.output_toggle_user_action;
  const cycle = reports.outputMode?.cycle_user_action;

  return (
    <Panel className="p-4" data-card="lighting-output">
      <SectionLabel>{term("output.title")}</SectionLabel>
      <div className="mt-2 flex flex-col divide-y divide-line-soft">
        <Row label={term("output.now")}>{term(on ? "output.on" : "output.off")}</Row>
        <Row label={term("rgb.brightness")}>{lighting.output_brightness}</Row>
        <Row label={term("rgb.background")}>
          {background?.enabled ? (
            <span className="flex items-center gap-2">
              <span className="size-3 rounded-full border border-line" style={{ background: wireHsvCss(background.hue, background.saturation, background.value) }} />
              {term(BACKGROUND[background.mode])}
            </span>
          ) : (
            term("output.off")
          )}
        </Row>
        {reports.compiledPolicy && <Row label={term("output.builtIn")}>{policy(reports.compiledPolicy)}</Row>}
        {own && <Row label={term("output.own")}>{policy(own)}</Row>}
        {reports.outputMode && (
          <>
            <Row label={term("output.rule")}>{term(RULE[reports.outputMode.mode])}</Row>
            <Row label={term("output.scope")}>{term(SCOPE[reports.outputMode.powered_only_scope])}</Row>
            <Row label={term("output.power")}>{term(reports.outputMode.powered ? "output.usb" : "output.battery")}</Row>
            {wake.length > 0 && (
              <Row label={term("output.wake")}>
                {wake.map((layer) => layerRef(names, layer, `L${layer}`)).join(", ")}
                {reports.outputMode.wake_active ? ` · ${term("output.on")}` : ""}
              </Row>
            )}
          </>
        )}
        {reports.conditionalScenes.length > 0 && <Row label={term("output.conditional")}>{reports.conditionalScenes.length}</Row>}
        {toggle !== undefined && <Row label={term("output.toggleKey")}>U{toggle}</Row>}
        {cycle !== undefined && <Row label={term("output.cycleKey")}>U{cycle}</Row>}
        {extension && (
          <>
            <Row label={term("output.effect")}>{effectLabel(term, bundle.extensionEffectNames[extension.state.effect] ?? `#${extension.state.effect}`)}</Row>
            <Row label={term("output.palette")}>{bundle.extensionPaletteNames[extension.state.palette] ?? `#${extension.state.palette}`}</Row>
            <Row label={term("output.valueSpeed")}>
              {extension.state.value} / {extension.state.speed}
            </Row>
          </>
        )}
      </div>
    </Panel>
  );
}
