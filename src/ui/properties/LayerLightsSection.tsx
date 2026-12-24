// Under the Colors tab's colors (ADR 0119): lights left on a layer slot the
// layer list does not show, with Clear…; a warning once the room all layers
// share is nearly full (in red once it is over); and how layers light, closed
// until opened. A layer's own Copy and Clear are in its ⋮ menu in the list.

import { isOverBudget, nearLimit, type SceneBudget } from "../../model/lighting/scene-budget";
import { Button } from "../shared/kit";
import { useTerms } from "../shared/terms";
import { SceneBudgetLine } from "../lighting/SceneBudgetLine";
import { useLayerLights } from "../lighting/useLayerLights";
import { LayerLightingSettings } from "./LayerLightingSettings";

/** From 80% of either limit, in plain words. */
function NearlyFull({ budget }: { budget: SceneBudget }) {
  const term = useTerms();
  const near = nearLimit(budget);
  if (!near.cells && !near.styles) return null;
  return (
    <div className="text-small leading-relaxed text-warn" data-scene-budget>
      {near.cells && <p>{term("lighting.nearCells", { used: budget.used, capacity: budget.capacity })}</p>}
      {near.styles && budget.styles && <p>{term("lighting.nearStyles", { used: budget.styles.used, capacity: budget.styles.capacity })}</p>}
    </div>
  );
}

export function LayerLightsSection() {
  const { budget, metadata, listed, nameOf, busy, clear } = useLayerLights();
  const term = useTerms();
  if (!budget) return null;
  const hidden = budget.layers.filter(({ layer }) => !listed.includes(layer));

  return (
    <div className="flex flex-col gap-3">
      {hidden.map(({ layer, cells }) => (
        <div key={layer} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-small text-mute" data-hidden-lights={layer}>
          <span>{term("rgb.unusedLayer", { layer: nameOf(layer), count: cells })}</span>
          <Button variant="outline" className="px-2.5 py-1 text-small" disabled={busy} onClick={() => void clear(layer)}>
            {term("rgb.clearLights")}
          </Button>
        </div>
      ))}
      {isOverBudget(budget) ? <SceneBudgetLine budget={budget} metadata={metadata} /> : <NearlyFull budget={budget} />}
      <details className="rounded-lg border border-line-soft bg-well px-3 py-2" data-layer-lighting>
        <summary className="cursor-pointer text-small font-semibold text-mute">{term("rgb.layerSettings")}</summary>
        <div className="mt-2">
          <LayerLightingSettings />
        </div>
      </details>
    </div>
  );
}
