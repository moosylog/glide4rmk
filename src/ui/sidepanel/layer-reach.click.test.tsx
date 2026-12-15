// @vitest-environment happy-dom
// A layer nothing can reach says so on its row in the side panel (todo 44):
// "No key turns this layer on" when nothing does; when only a key on a layer
// out of reach does, the line names it and a click goes to that key.

import { describe, expect, it } from "vitest";
import type { KeyAction } from "../../model/wire";
import type { ConnectedBundle } from "../../model/workbench-state";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { speak } from "../../test/voices";
import { analyzeUsage, keyActionRefs, layerReach, usageInputOf } from "../../workbench/usage";
import { termFor } from "../terms";
import { SidePanel } from "./SidePanel";

const key = (code: string): KeyAction => ({ Single: { Key: { Hid: code as never } } });
const mo = (layer: number): KeyAction => ({ Single: { LayerOn: layer } });

/** The plain Glove80, with nothing left that turns layer 1 or 2 on but a key on layer 1 that turns on 2. */
function cutOff(bundle: ConnectedBundle): void {
  const image = bundle.image;
  const layers = image.layers.map((cells) => cells.map((action) => (keyActionRefs(action).activates.some((layer) => layer === 1 || layer === 2) ? key("A") : action)));
  layers[1] = [mo(2), ...layers[1].slice(1)];
  bundle.image = { ...image, layers };
}

const rowOf = (page: Mounted, layer: number) => page.page.querySelector(`[data-row="${layer}"]`)!;
const noteOf = (page: Mounted, layer: number) => rowOf(page, layer).querySelector('[data-testid="layer-reach"]');

describe("a layer nothing reaches", () => {
  it("says so on its row, and goes to the one key that would turn it on", async () => {
    speak("friendly");
    const page = await mountWorkbench(<SidePanel />, { fixture: "plain", mode: "draft", connected: cutOff });
    // The layout is as the test means it: layer 1 reached by nothing, layer 2 only from layer 1.
    const usage = analyzeUsage(usageInputOf(page.state().want, page.bench.bundle.caps.num_cols));
    expect(layerReach(usage.layers[1], true)).toEqual({ kind: "nothing" });
    expect(layerReach(usage.layers[2], true)?.kind).toBe("only-unreached");

    expect(noteOf(page, 0)).toBeNull();
    expect(noteOf(page, 1)?.textContent).toBe(termFor("layers.reachNothing", "friendly"));
    const note = noteOf(page, 2)!;
    expect(note.textContent).toContain("Turned on only from");
    await page.click(note);
    expect(page.state().uiLayer).toBe(1);
    expect(page.state().selection).toEqual({ type: "key", row: 0, col: 0 });
  });

  it("is not said once a key on a reached layer turns it on again", async () => {
    const page = await mountWorkbench(<SidePanel />, { fixture: "plain", mode: "draft", connected: cutOff });
    expect(noteOf(page, 1)).not.toBeNull();
    await page.run(() => page.bench.io.setKey(0, 0, 0, mo(1)));
    expect(noteOf(page, 1)).toBeNull();
    expect(noteOf(page, 2)).toBeNull();
  });
});
