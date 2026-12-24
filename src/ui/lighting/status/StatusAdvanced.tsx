// Everything on the Status tab beyond the lock lights, closed until opened:
// the battery, connection, layer and keyboard cards, the ready-made setups, the
// rule table and the firmware's own lights.

import { occupiedLayers } from "../../../model/layer-names";
import type { CardId } from "../../../model/lighting/status-match";
import { layerMetadataOf } from "../../../workbench/wanted";
import { SectionLabel } from "../../shared/kit";
import { useWorkbench } from "../../shared/state";
import { useTerms } from "../../shared/terms";
import { useCapabilities } from "../../shared/use-capabilities";
import { ConditionalRulesPanel } from "../ConditionalRulesPanel";
import { FirmwareRulesPanel } from "../FirmwareRulesPanel";
import { StatusSetupsInFlows } from "../StatusSetupsInFlows";
import { LOCK_CARDS } from "./cardNames";
import { CARD_GRID, StatusCard } from "./StatusCard";
import type { StatusCards } from "./useStatusCards";

export function StatusAdvanced({ cards }: { cards: StatusCards }) {
  const term = useTerms();
  const capabilities = useCapabilities();
  const { bundle, state } = useWorkbench();
  const { lights, layer, set, builtIn } = cards;
  const indicators = capabilities.has("lighting.rules.indicators");
  const numbers = (count: number) => Array.from({ length: count }, (_, index) => index);
  const layers = occupiedLayers(layerMetadataOf(state), bundle.caps.num_layers);

  /** What this keyboard can show, then whatever has a light anyway. */
  const group = (kinds: RegExp, offered: CardId[]) => [
    ...new Set([...offered, ...[...set.keys(), ...builtIn.keys()].filter((card) => kinds.test(card)).sort()]),
  ];
  const groups: Array<[string, CardId[]]> = [
    [term("device.battery"), group(/^battery:/, numbers(lights.split ? 2 : 1).map((node) => `battery:${node}`))],
    [term("device.connection"), group(/^(bluetooth:|usb$)/, lights.bleProfiles > 0 ? [...numbers(lights.bleProfiles).map((profile) => `bluetooth:${profile}`), "usb"] : [])],
    [term("layers.heading"), group(/^layer:/, layers.filter((index) => index === layer || indicators).map((index) => `layer:${index}`))],
    [
      term("area.device"),
      group(/^(effects|policy|maintenance)$/, [
        ...(lights.effectsLight ? ["effects"] : []),
        ...(lights.policyLight ? ["policy"] : []),
        ...(capabilities.has("lighting.rules.device") ? ["maintenance"] : []),
      ]),
    ],
  ];
  const lit = [...set.keys()].filter((card) => !LOCK_CARDS.includes(card)).length;

  return (
    <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-advanced>
      <summary className="cursor-pointer text-small font-semibold text-mute">
        {term("keyboard.advanced")}
        {lit > 0 && <span className="ml-2 font-normal text-faint">{term("status.lit", { count: lit })}</span>}
      </summary>
      <div className="mt-2 flex flex-col gap-3">
        {groups.map(
          ([title, shown]) =>
            shown.length > 0 && (
              <section key={title} className="flex flex-col gap-1.5">
                <SectionLabel>{title}</SectionLabel>
                <div className={CARD_GRID}>
                  {shown.map((card) => (
                    <StatusCard key={card} card={card} cards={cards} />
                  ))}
                </div>
              </section>
            ),
        )}
        <StatusSetupsInFlows />
        <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-rules>
          <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.statusRules")}</summary>
          <div className="mt-2">
            <ConditionalRulesPanel />
          </div>
        </details>
        {capabilities.has("lighting.compiled") && <FirmwareRulesPanel />}
      </div>
    </details>
  );
}
