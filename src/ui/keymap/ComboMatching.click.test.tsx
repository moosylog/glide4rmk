// @vitest-environment happy-dom
// How a combo finds its keys, chosen in Focus Mode: by place or by what the
// keys do on the layer shown. The keys carry over; the action and layers stay.

import { describe, expect, it } from "vitest";
import type { ComboDefinition, KeyAction } from "../../model/action-types";
import { actionThrough, comboIsActions, comboLayers, layerMask } from "../../model/combos";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { ComboEditor } from "./ComboEditor";
import { useComboFocus } from "./useComboFocus";

const ESC = { Single: { Key: { Hid: "Escape" } } } as KeyAction;
const combo = (layer: number | undefined): ComboDefinition => ({
  Positions: { positions: [{ row: 1, col: 0 }, { row: 1, col: 1 }], output: ESC, layers: layerMask(layer) },
});

function Focus() {
  const focus = useComboFocus();
  return focus ? <ComboEditor focus={focus} size={300} /> : null;
}

async function open(seed: ComboDefinition): Promise<Mounted> {
  const page = await mountWorkbench(<Focus />, { board: { ...glove80Board, seedCombos: [seed] }, mode: "draft" });
  await page.dispatch({ type: "select", selection: { type: "combo", index: 0 } });
  return page;
}

async function choose(page: Mounted, value: "positions" | "actions") {
  const select = page.page.querySelector<HTMLSelectElement>('[data-testid="combo-matching"]')!;
  await page.run(() => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!.call(select, value);
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  return select;
}

describe("a combo's matching", () => {
  it("offers the way it matches now", async () => {
    const page = await open(combo(undefined));
    expect(page.page.querySelector<HTMLSelectElement>('[data-testid="combo-matching"]')!.value).toBe("positions");
  });

  it("matches by action: the keys become what they do on the layer, and the action stays", async () => {
    const page = await open(combo(undefined));
    const select = await choose(page, "actions");
    const stored = page.state().want.combos[0];
    expect(comboIsActions(stored)).toBe(true);
    const cols = page.bench.bundle.caps.num_cols;
    const layers = page.state().want.layers;
    const expected = [1 * cols + 0, 1 * cols + 1].map((offset) => actionThrough(layers, 0, offset));
    expect(stored).toMatchObject({ Actions: { output: ESC } });
    expect("Actions" in stored && stored.Actions.actions).toEqual(expected.filter((one, at) => expected.findIndex((other) => JSON.stringify(other) === JSON.stringify(one)) === at && one !== "No" && one !== "Transparent"));
    expect(select.value).toBe("actions");
  });

  it("keeps the layers it works on", async () => {
    const page = await open(combo(2));
    await choose(page, "actions");
    expect(comboLayers(page.state().want.combos[0])).toEqual([2]);
  });
});
