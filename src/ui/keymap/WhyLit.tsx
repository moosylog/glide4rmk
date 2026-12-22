// "Why is this key lit?" in the key editor's Key lighting tab (ADR 0068, todo
// 64): every source that lights the selected key on the layer shown, top first
// (model/lighting/compositor.ts, keySources), each with the action that removes
// it from this key or turns it off: this key's status lights (set_rules without
// them), its try-out light (the overlay, outside the draft), its light on the
// layer (clear_scene_cells on that key; status lights stay), and the effect and
// the background, which go off on every key (as the Overview turns them off).
// What the firmware has built in says so and has no action.

import { Fragment, type ReactNode } from "react";
import { Button, SectionLabel } from "../kit";
import { useBusy, useWorkbench } from "../state";
import { useTerms } from "../terms";
import { showToast } from "../messages/store";
import { layerName } from "../layer-names";
import { effectColor, wireHsvCss } from "../lighting/decor";
import { effectLabel } from "../lighting/effectLabel";
import { useLightActions } from "../lighting/useLightActions";
import { whereItWent } from "../lighting/whereItGoes";
import type { ChangeDestination } from "../../workbench";
import { keySources, type KeySource } from "../../model/lighting/compositor";
import { extensionOf, layerMetadataOf, lightingStateOf } from "../../workbench/wanted";

const SOURCE_NAMES = {
  status: "rgb.status",
  builtInStatus: "rgb.builtInStatus",
  tryOut: "rgb.tryOut",
  layer: "rgb.layers",
  builtInLayer: "rgb.builtInLayer",
  background: "rgb.background",
} as const;

function Row({ kind, name, line, swatch, action }: { kind: KeySource["kind"]; name: string; line: string; swatch?: string; action?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-3 py-2" data-key-source={kind}>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-body font-semibold text-ink">
          {name}
          {swatch && <span className="size-3 shrink-0 rounded-full border border-line" style={{ background: swatch }} />}
        </span>
        <span className="block truncate text-small text-mute">{line}</span>
      </span>
      {action}
    </li>
  );
}

/** `brief`: the Lights panel's one line, naming what covers the key, with its action. */
export function WhyLit({ led, layer, brief }: { led: number; layer: number; brief?: boolean }) {
  const { bundle, state, io } = useWorkbench();
  const term = useTerms();
  const busy = useBusy().lightingBusy;
  const actions = useLightActions();
  const lighting = lightingStateOf(state);
  const extension = extensionOf(state);
  const rules = state.want.runtimeConditionalScenes;
  const name = layerName(layerMetadataOf(state), layer);
  const sources = keySources(led, layer, {
    rules,
    builtInRules: state.reports.lighting.conditionalScenes,
    overlay: state.reports.lighting.overlay,
    scenes: state.want.scenes,
    compiledScenes: state.reports.lighting.compiledScenes,
    effectOn: (extension?.state.value ?? 0) > 0,
    backgroundOn: lighting?.background.enabled ?? false,
  });

  const button = (label: string, onClick: () => void, title?: string) => (
    <Button variant="outline" className="shrink-0 px-2.5 py-1 text-small" disabled={busy} title={title} data-remove onClick={onClick}>
      {label}
    </Button>
  );
  /** "Status lights removed from this key in the draft: press Send". */
  const removed = (what: string, went: ChangeDestination) => showToast(term("rgb.keyCleared", { what, where: term(whereItWent(went)) }), { tone: "ok" });

  /** The button that removes a source from this key or turns it off; none for what is built in. */
  const actionOf = (source: KeySource): ReactNode => {
    switch (source.kind) {
      case "status": {
        const what = term("rgb.status");
        const remove = async () => {
          const result = await io.apply("set_rules", { rules: rules.filter((rule) => rule.cell.led_id !== led) });
          if (result.ok) removed(what, result.went);
          else actions.said(result, "rgb.cleared", what);
        };
        return button("Remove", () => void remove());
      }
      case "tryOut": {
        const clear = () => {
          io.tryOut([], [led]);
          removed(term("rgb.tryOut"), "keyboard");
        };
        return button("Clear", clear);
      }
      case "layer": {
        const what = term("rgb.layers");
        const remove = async () => {
          const result = await io.apply("clear_scene_cells", { layers: [layer], leds: [led] });
          if (result.ok) removed(what, result.went);
          else actions.said(result, "rgb.cleared", what);
        };
        return button("Remove", () => void remove());
      }
      case "effect":
        return button("Turn off", actions.turnOffEffect, term("rgb.everyKey"));
      case "background":
        return button("Turn off", actions.turnOffBackground, term("rgb.everyKey"));
      default:
        return null;
    }
  };

  const rowOf = (source: KeySource): ReactNode => {
    const action = actionOf(source);
    switch (source.kind) {
      case "status":
        return <Row kind={source.kind} name={term("rgb.status")} line={term("rgb.keyStatusLine", { count: source.count })} action={action} />;
      case "builtInStatus":
        return <Row kind={source.kind} name={term("rgb.builtInStatus")} line={term("rgb.compiled", { count: source.count })} />;
      case "tryOut":
        return <Row kind={source.kind} name={term("rgb.tryOut")} line={term("rgb.keyTryOutLine")} swatch={effectColor(source.effect)} action={action} />;
      case "layer":
        return <Row kind={source.kind} name={term("rgb.layers")} line={term("rgb.keyLayerLine", { layer: name })} swatch={effectColor(source.effect)} action={action} />;
      case "builtInLayer":
        return <Row kind={source.kind} name={term("rgb.builtInLayer")} line={term("rgb.keyBuiltInLine", { layer: name })} swatch={effectColor(source.effect)} />;
      case "effect":
        return (
          <Row
            kind={source.kind}
            name={term("rgb.effect")}
            line={effectLabel(term, bundle.extensionEffectNames[extension?.state.effect ?? -1] ?? term("rgb.effect"))}
            action={action}
          />
        );
      case "background": {
        const background = lighting!.background;
        return (
          <Row
            kind={source.kind}
            name={term("rgb.background")}
            line={background.mode}
            swatch={wireHsvCss(background.hue, background.saturation, background.value)}
            action={action}
          />
        );
      }
    }
  };

  if (brief) {
    const [top, next] = sources;
    const nameOf = (source: KeySource) =>
      source.kind === "effect"
        ? `${term("rgb.effect")} ${effectLabel(term, bundle.extensionEffectNames[extension?.state.effect ?? -1] ?? "")}`.trim()
        : term(SOURCE_NAMES[source.kind]);
    const conditional = top && (top.kind === "status" || top.kind === "builtInStatus") && next;
    return (
      <div className="flex flex-wrap items-center gap-2 text-small text-mute" data-why-lit>
        <span className="min-w-0">
          {!top ? term("lights.whyNone") : term("lights.why", { source: conditional ? term("lights.whyThen", { source: nameOf(top), next: nameOf(next) }) : nameOf(top) })}
        </span>
        {top && actionOf(top)}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5" data-why-lit>
      <SectionLabel>{term("rgb.why")}</SectionLabel>
      {sources.length === 0 ? (
        <p className="text-small text-mute">{term("rgb.whyNone")}</p>
      ) : (
        <>
          <p className="text-small leading-relaxed text-faint">{term("rgb.whyHelp")}</p>
          <ul className="divide-y divide-line-soft rounded-xl border border-line">
            {sources.map((source) => (
              <Fragment key={source.kind}>{rowOf(source)}</Fragment>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
