// The lights entries of a layer's ⋮ menu (ADR 0119): "Copy lights to…", which
// opens a second menu of the other layers, and "Clear lights…". Only on a layer
// that has lights.

import { useState, type ReactNode } from "react";
import { useLayerLights } from "../lighting/useLayerLights";
import { RowMenu, type MenuEntry } from "../shared/RowMenu";
import { useTerms } from "../shared/terms";

export function useLayerLightsMenu() {
  const { listed, countOf, nameOf, busy, clear, copy } = useLayerLights();
  const term = useTerms();
  /** Where the menu of layers to copy to is open, and from which layer. */
  const [copying, setCopying] = useState<{ x: number; y: number; from: number } | null>(null);

  const entries = (layer: number): MenuEntry[] =>
    countOf(layer) === 0
      ? []
      : [
          "-",
          { id: "copy-lights", label: term("rgb.copyLights"), disabled: busy || listed.length < 2 },
          { id: "clear-lights", label: term("rgb.clearLights"), disabled: busy },
        ];

  const act = (at: { x: number; y: number; id: number }, id: string) => {
    if (id === "copy-lights") setCopying({ x: at.x, y: at.y, from: at.id });
    else if (id === "clear-lights") void clear(at.id);
  };

  let menu: ReactNode = null;
  if (copying) {
    const { from } = copying;
    const heading = term("rgb.copyToHeading", { layer: nameOf(from) });
    menu = (
      <RowMenu
        x={copying.x}
        y={copying.y}
        label={heading}
        items={[
          { heading },
          ...listed
            .filter((layer) => layer !== from)
            .map((layer) => ({
              id: `to-${layer}`,
              label: nameOf(layer),
              hint: countOf(layer) > 0 ? term("rgb.layerCount", { count: countOf(layer) }) : undefined,
            })),
        ]}
        onAction={(id) => {
          setCopying(null);
          void copy(from, Number(id.slice(3)));
        }}
        onClose={() => setCopying(null)}
      />
    );
  }

  return { entries, act, menu };
}
