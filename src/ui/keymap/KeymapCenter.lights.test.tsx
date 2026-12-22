import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderInWorkbench, testWorkbench } from "../../test/workbench";
import type { Selection } from "../../model/view-types";
import type { LightingSceneCell } from "../../model/wire";
import { WorkbenchContext } from "../state";

import { LightsAdvancedTab } from "../lighting/LightsAdvancedTab";
import { useEffectsDraft } from "../properties/useEffectsDraft";
import { KeymapCenter } from "./KeymapCenter";
import { openBundle } from "../../workbench/open";
import { initialWorkbenchState } from "../../workbench";
import { mockProvider } from "../../session/mock/board";
import { glove80Board } from "../../session/mock/glove80";
import { effectColor } from "../lighting/decor";

function LightsAdvanced() {
  return <LightsAdvancedTab fx={useEffectsDraft()} />;
}

const compiledScenes: LightingSceneCell[] = [
  { layer: 0, led_id: 4, effect: { Solid: { color: { r: 0, g: 200, b: 0 } } } },
];

describe("several keys selected", () => {
  it("rings every selected key on the canvas, and names the selection on each", async () => {
    const session = await mockProvider(glove80Board).connect();
    try {
      const bundle = await openBundle(session);
      const [a, b, c] = bundle.model.keys;
      const selection: Selection = { type: "key", row: c.row, col: c.col, more: [a, b].map(({ row, col }) => ({ row, col })) };
      const html = renderInWorkbench(<KeymapCenter />, { bundle, state: { ...initialWorkbenchState(bundle), view: { ...initialWorkbenchState(bundle).view, selection } } });
      // The thin ring of a key selected with others; the editor's key keeps the one ring it always had.
      expect(html.match(/stroke-opacity="0.9"/g)).toHaveLength(2);
      expect(html.match(/Selected with 2 more\./g)).toHaveLength(3);
    } finally {
      await session.close();
    }
  });
});

describe("firmware lights without a runtime table", () => {
  it("lights the keymap canvas when firmware has compiled cells but no runtime table", async () => {
    const session = await mockProvider({
      ...glove80Board, sceneCapacity: 0, seedScenes: [], initialDefaultLayer: 0,
      compiledScenes,
    }).connect();
    try {
      const bundle = await openBundle(session);
      const value = testWorkbench({ bundle, state: initialWorkbenchState(bundle) });
      const html = renderToStaticMarkup(
        <WorkbenchContext value={value}><KeymapCenter /></WorkbenchContext>,
      );
      expect(bundle.sceneStatus).toBeNull();
      expect(html).toContain(`fill="${effectColor(compiledScenes[0].effect)}"`);
      expect(html).toMatch(/aria-label="(Show|Hide) lights"/);
    } finally {
      await session.close();
    }
  });
});

describe("try out (not saved)", () => {
  const draw = (kind: "webhid" | "offline", overlayReadSupported: boolean) =>
    renderInWorkbench(<LightsAdvanced />, {
      bundle: { info: { serial_number: "test" }, lightingState: { revision: 1, output_enabled: true, output_brightness: 200, background: { enabled: false, hue: 0, saturation: 0, value: 0, speed: 0, mode: "Solid" }, overlay_len: 0 }, sceneStatus: { capacity: 100 }, overlayReadSupported, session: { kind } },
      state: { want: { scenes: [] }, view: { uiLayer: 0 }, reports: { lighting: { compiledScenes } } },
    });

  it("is offered for a connected keyboard with an overlay, never without one or in a file", () => {
    expect(draw("webhid", true)).toContain("Try out (not saved)");
    expect(draw("webhid", false)).not.toContain("Try out (not saved)");
    expect(draw("offline", true)).not.toContain("Try out (not saved)");
  });
});
