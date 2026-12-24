// @vitest-environment happy-dom
// The lights have one set of names (ADR 0068), in both voices: Review
// & send and Undo name a layer's lights and the status lights as the Lights panel does.

import { describe, expect, it } from "vitest";
import type { LightingEffect } from "../model/lighting-types";
import { newRule } from "../model/lighting/rules";
import { glove80Board } from "../session/mock/glove80";
import { memorySession } from "../session/mock/board";
import { mountWorkbench } from "../test/mount";
import { speak, VOICES } from "../test/voices";
import { termFor } from "./shared/terms";
import { useWorkbench } from "./shared/state";
import { ReviewWindow } from "./draft/ReviewWindow";

const red: LightingEffect = { Solid: { color: { r: 200, g: 0, b: 0 } } };

let undoLabel: string | null = null;
function UndoProbe() {
  undoLabel = useWorkbench().history.undoLabel;
  return null;
}

describe.each(VOICES)("the lights' names (%s)", (voice) => {
  it("in Review & send and Undo", async () => {
    speak(voice);
    const page = await mountWorkbench(
      <>
        <ReviewWindow onClose={() => {}} />
        <UndoProbe />
      </>,
      { board: memorySession(glove80Board, "mock"), mode: "draft" },
    );
    await page.run(() => page.bench.io.apply("set_rules", { rules: [newRule(34, red)] }));
    await page.run(() => page.bench.io.apply("set_layer_lights", { layer: 0, cells: [{ led: 34, effect: red }] }));
    const layer = termFor("rgb.layersOn", voice, { layer: "Base" });
    await page.until(() => page.shows(layer), "the layer's lights in Review");
    expect(page.shows(termFor("rgb.status", voice))).toBe(true);
    expect(undoLabel).toBe(layer);
  });
});
