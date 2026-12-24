// The open rule: which key's light it sets, the conditions it waits for and
// the effect it shows. Conditions the firmware's rule table cannot store are
// not offered (capabilities: lighting.rules.indicators, lighting.rules.device).

import { useEffect } from "react";
import { buildEffect, effectKind, effectRgb, effectTiming } from "../../../model/lighting/effect";
import { BLACK_EFFECT } from "../../../model/lighting/preview";
import type { Rule } from "../../../model/lighting/rules";
import { KeyLightFields } from "../KeyLightFields";
import { lightView } from "../lightView";
import { useKeyLights } from "../useKeyLights";
import { Button, SectionLabel } from "../../shared/kit";
import { showToast } from "../../shared/messages/store";
import { useWorkbench } from "../../shared/state";
import { statusStore, useStatusStore } from "../status/statusStore";
import { useCapabilities } from "../../shared/use-capabilities";
import { useTerms } from "../../shared/terms";
import { CellConditions } from "./CellConditions";
import { ConnectionCondition } from "./ConnectionCondition";
import { StateConditions } from "./StateConditions";

export function RuleEditor({
  rule,
  number,
  edit,
  onClose,
  ledName,
  numLayers,
  nameOf,
  nodes,
}: {
  rule: Rule;
  /** Its place in the table, from 1. */
  number: number;
  edit: (next: Rule) => void;
  onClose: () => void;
  ledName: (id: number) => string;
  numLayers: number;
  nameOf: (layer: number) => string;
  nodes: readonly number[];
}) {
  const term = useTerms();
  const capabilities = useCapabilities();
  // The tagged rule table alone carries the keyboard's own state; firmware with
  // only the earlier predicate bits speaks a shorter cell that has no room for it.
  const deviceState = capabilities.has("lighting.rules.device");
  const predicates = capabilities.has("lighting.rules.indicators");
  const { state } = useWorkbench();
  const lights = useKeyLights();
  const picking = useStatusStore().picking === "rule";
  // The next key on the board is the open rule's.
  useEffect(() =>
    statusStore.onPick("rule", (key) => {
      if (key.ledId === undefined) return void showToast(term("lights.noLed"));
      statusStore.set({ picking: null });
      edit({ ...rule, cell: { ...rule.cell, led_id: key.ledId } });
    }),
  );
  useEffect(
    () => () => {
      if (statusStore.get().picking === "rule") statusStore.set({ picking: null });
    },
    [],
  );

  return (
    <div className="mt-2.5 flex flex-col gap-2.5 rounded-lg border border-line bg-raised p-2.5">
      <div className="flex items-center justify-between">
        <SectionLabel>{term("rules.number", { number })}</SectionLabel>
        <button type="button" onClick={onClose} className="cursor-pointer text-caption text-faint hover:text-mute">
          close
        </button>
      </div>

      <div className="flex items-center justify-between gap-3 text-body text-mute">
        {term("lighting.ruleKey")}
        <span className="min-w-0 truncate text-ink">{ledName(rule.cell.led_id)}</span>
      </div>
      <Button
        variant="outline"
        className="self-end py-1"
        aria-pressed={picking}
        onClick={() => statusStore.set({ picking: picking ? null : "rule", layer: state.view.uiLayer })}
      >
        {term("status.chooseOnBoard")}
      </Button>

      <CellConditions rule={rule} edit={edit} numLayers={numLayers} nameOf={nameOf} nodes={nodes} />

      {predicates && (
        <>
          <StateConditions rule={rule} edit={edit} numLayers={numLayers} nameOf={nameOf} deviceState={deviceState} />
          <ConnectionCondition rule={rule} edit={edit} />
        </>
      )}

      <div className="flex flex-col gap-2 border-t border-line-soft pt-2">
        <SectionLabel>{term("rgb.effect")}</SectionLabel>
        <KeyLightFields
          key={number}
          light={{ kind: "color", color: effectRgb(rule.cell.effect), effect: effectKind(rule.cell.effect), timing: effectTiming(rule.cell.effect) }}
          lights={lights}
          onChange={(light) => {
            if (light.kind !== "color" && light.kind !== "off") return;
            const effect = light.kind === "off" ? BLACK_EFFECT : buildEffect(light.effect, light.color, light.timing);
            edit({ ...rule, cell: { ...rule.cell, effect } });
          }}
          onTyping={(light) => {
            if (light.kind !== "color") return;
            const effect = buildEffect(light.effect, light.color, light.timing);
            lightView.setUnapplied({ typed: { base: state.want, leds: [rule.cell.led_id], effect, replaces: rule.cell.effect } });
          }}
        />
      </div>
    </div>
  );
}
