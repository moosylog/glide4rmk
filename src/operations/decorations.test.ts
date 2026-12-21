// set_key_decorations (ADR 0094): the image goes back as it came in, the
// layout's decorations change, a key keeps what it is not given again, and
// a Flow's later calls name layers as an earlier layer rewrite left them.

import { describe, expect, it } from "vitest";
import type { KeyAction } from "../model/wire";
import type { KeyboardImage } from "../sync/image";
import { noLabels } from "../model/behavior-labels";
import { noDecorations, type Decorations } from "../model/decorations";
import { runOperation, type OperationFacts, type OperationResult } from ".";
import { foldCalls } from "./flows";

const A = { Single: { Key: { Hid: "A" } } } as KeyAction;

/** Three layers of two keys, all A. */
function image(): KeyboardImage {
  return {
    metadata: [
      { occupied: true, name: "Base" },
      { occupied: true, name: "Typing" },
      { occupied: true, name: "Nav" },
      { occupied: false, name: "" },
    ],
    layers: [[A, A], [A, A], [A, A], ["No", "No"]],
    encoders: [[], [], [], []],
    defaultLayer: 0,
    combos: [],
    morse: [],
    forks: [],
    macroOps: [],
    behaviorOptions: { combo_timeout_ms: 50 } as never,
    autoMouseLayers: [],
    scenes: [],
    runtimeConditionalScenes: [],
    wakeLayers: 0,
    pointing: null,
    morseProfiles: [],
    holdTriggerPositions: [],
  };
}

const factsWith = (decorations?: Decorations): OperationFacts => ({
  board: null,
  bleProfiles: 4,
  cols: 2,
  sceneCapacity: null,
  ruleCapacity: null,
  activeLayers: [],
  compiledScenes: [],
  compiledRules: [],
  ledNodes: {},
  labels: noLabels(),
  macroSpace: null,
  holdTriggerCapacity: null,
  ...(decorations && { decorations }),
});

const decorate = (input: unknown, facts = factsWith()) => runOperation("set_key_decorations", image(), input as never, facts);
const ok = (result: OperationResult) => {
  if (!result.ok) throw new Error(result.message);
  return result;
};

describe("set_key_decorations", () => {
  it("decorates keys by layer and place, and leaves the image as it was", () => {
    const done = ok(decorate({ keys: [{ layer: 1, row: 0, col: 1, background: "#ffecb3", label: "Esc" }, { layer: 0, row: 0, col: 0, icon: "fa-copy" }] }));
    expect(done.decorations).toEqual({ "1.1": { background: "#ffecb3", label: "Esc" }, "0.0": { icon: "fa-copy" } });
    expect(done.image).toEqual(image());
  });

  it("keeps what a key has unless it is given again, and an empty text or clear takes it off", () => {
    const had = factsWith({ "0.1": { background: "#ffecb3", label: "Esc" } });
    expect(ok(decorate({ keys: [{ layer: 0, row: 0, col: 1, icon: "fa-copy" }] }, had)).decorations).toEqual({ "0.1": { background: "#ffecb3", label: "Esc", icon: "fa-copy" } });
    expect(ok(decorate({ keys: [{ layer: 0, row: 0, col: 1, label: "" }] }, had)).decorations).toEqual({ "0.1": { background: "#ffecb3" } });
    expect(ok(decorate({ keys: [{ layer: 0, row: 0, col: 1, clear: true }] }, had)).decorations).toEqual(noDecorations);
    expect(ok(decorate({ keys: [{ layer: 0, row: 0, col: 1, clear: true, label: "New" }] }, had)).decorations).toEqual({ "0.1": { label: "New" } });
  });

  it("refuses a key that is not there, and changes nothing", () => {
    expect(decorate({ keys: [{ layer: 9, row: 0, col: 0, label: "x" }] })).toMatchObject({ ok: false, message: "Layer 9 does not exist" });
    expect(decorate({ keys: [{ layer: 0, row: 0, col: 2, label: "x" }] })).toMatchObject({ ok: false, message: "There is no key at row 0, column 2" });
  });
});

describe("a Flow's calls that decorate", () => {
  it("name the layers as an earlier layer rewrite left them", () => {
    const had = factsWith({ "2.0": { label: "Nav" } });
    // Typing is deleted: Nav moves from slot 2 to slot 1, and the next call decorates it there.
    const folded = foldCalls(image(), [
      { name: "delete_layer", input: { layer: 1 } },
      { name: "set_key_decorations", input: { keys: [{ layer: 1, row: 0, col: 1, background: "#d6ecff" }] } },
    ], had);
    expect(folded).toMatchObject({ ok: true, decorations: { "1.0": { label: "Nav" }, "1.1": { background: "#d6ecff" } } });
  });

  it("leave the decorations out of the result when no call set any", () => {
    const folded = foldCalls(image(), [{ name: "rename_layer", input: { layer: 1, name: "Typing 2" } }], factsWith({ "0.0": { label: "x" } }));
    expect(folded).toMatchObject({ ok: true });
    expect(folded.ok && folded.decorations).toBeUndefined();
  });
});
