// Everything on the Status tab beyond the lock lights, closed until opened.

import { useTerms } from "../../terms";
import { useCapabilities } from "../../use-capabilities";
import { ConditionalRulesPanel } from "../ConditionalRulesPanel";
import { FirmwareRulesPanel } from "../FirmwareRulesPanel";
import { StatusSetupsInFlows } from "../StatusSetupsInFlows";
import type { StatusCards } from "./useStatusCards";

export function StatusAdvanced({ cards }: { cards: StatusCards }) {
  const term = useTerms();
  const capabilities = useCapabilities();
  return (
    <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-advanced data-layer={cards.layer}>
      <summary className="cursor-pointer text-small font-semibold text-mute">Advanced</summary>
      <div className="mt-2 flex flex-col gap-3">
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
