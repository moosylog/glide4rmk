// Under the Colors tab's colors (ADR 0119) on simulated boards, in both voices:
// lights on a slot the layer list does not show, the room all layers share once
// it is nearly full, and how layers light up and which wake the lights.

import { describe, expect, it } from "vitest";
import type { WorkbenchState } from "../../workbench/state";
import type { ConnectedBundle } from "../../session/bundle";
import { mockProvider, type BoardSpec } from "../../session/mock/board";
import { glove80Board } from "../../session/mock/glove80";
import { stub48Board } from "../../session/mock/stub48";
import { renderInWorkbench } from "../../test/workbench";
import { openBundle } from "../../workbench/open";
import { speak, VOICES } from "../../test/voices";
import { termFor } from "../shared/terms";
import { initialWorkbenchState } from "../../workbench";
import { LayerLightsSection } from "./LayerLightsSection";

async function onBoard(spec: BoardSpec, run: (bundle: ConnectedBundle) => void): Promise<void> {
  const session = await mockProvider(spec).connect();
  try {
    run(await openBundle(session));
  } finally {
    await session.close();
  }
}

const draw = (bundle: ConnectedBundle, state: Partial<WorkbenchState> = {}) => renderInWorkbench(<LayerLightsSection />, { bundle, state });
const lit = (layer: number, count: number) => Array.from({ length: count }, (_, led) => ({ layer, led_id: led, effect: { Solid: { color: { r: 255, g: 0, b: 0 } } } }));

describe("Layer lights", () => {
  it.each(VOICES)("says nothing about the room until 80%% of it is used (%s)", async (voice) => {
    speak(voice);
    await onBoard({ ...glove80Board, sceneCapacity: 100 }, (bundle) => {
      const want = (count: number) => ({ ...initialWorkbenchState(bundle).want, scenes: lit(0, count) });
      expect(draw(bundle, { want: want(79) })).not.toContain("data-scene-budget");
      expect(draw(bundle, { want: want(80) })).toContain(termFor("lighting.nearCells", voice, { used: 80, capacity: 100 }));
      expect(draw(bundle, { want: want(80) })).not.toContain("text-danger");
    });
  });

  it("shows lights left on a slot the layer list does not show, with Clear", async () => {
    speak("friendly");
    await onBoard(glove80Board, (bundle) => {
      const start = initialWorkbenchState(bundle).want;
      // Every slot of the simulated Glove80 is in use: free the last one.
      const slot = start.metadata!.length - 1;
      const metadata = start.metadata!.map((entry, layer) => (layer === slot ? { ...entry, occupied: false } : entry));
      const html = draw(bundle, { want: { ...start, metadata, scenes: [...start.scenes, ...lit(slot, 3)] } });
      expect([...html.matchAll(/data-hidden-lights="(\d+)"/g)].map((match) => Number(match[1]))).toEqual([slot]);
      expect(html).toContain(termFor("rgb.clearLights", "friendly"));
      expect(draw(bundle)).not.toContain("data-hidden-lights");
    });
  });

  it("offers how layers light up and which wake the lights", async () => {
    speak("technical");
    await onBoard(glove80Board, (bundle) => {
      const html = draw(bundle);
      expect(html).toContain("<details class=");
      expect(html).not.toContain("<details open");
      expect(html).toContain("Top layer only");
      expect(html).toContain("Every active layer");
      expect(html).toContain("Wake the lights while they are off");
      // The Glove80's Magic layer (layer 2) wakes them.
      expect(html).toMatch(/aria-pressed="true"[^>]*>Magic</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>Base</);
      expect(html).not.toContain("kept in this browser");
    });
  });

  it("says which layers to clear when the layout needs more than the keyboard holds", async () => {
    await onBoard({ ...glove80Board, sceneCapacity: 100 }, (bundle) => {
      const want = { ...initialWorkbenchState(bundle).want, scenes: [...lit(0, 80), ...lit(2, 30)] };
      for (const voice of VOICES) {
        speak(voice);
        const words = termFor("lighting.budgetOver", voice, { used: 110, capacity: 100, layers: "Base (80) and Magic (30)", over: 10 });
        expect(draw(bundle, { want })).toContain(words.replaceAll("'", "&#x27;"));
      }
      expect(draw(bundle, { want })).toMatch(/class="[^"]*text-danger[^"]*" data-scene-budget/);
    });
  });

  it("is not there on a keyboard without layer lights", async () => {
    await onBoard(stub48Board, (bundle) => {
      expect(draw(bundle)).toBe("");
    });
  });
});
