// @vitest-environment happy-dom
// A combo that matches actions takes a trigger picked from the key picker (an
// action on no key) and links to the chord window in Layout properties.

import { describe, expect, it } from "vitest";
import type { ComboDefinition, KeyAction } from "../../model/action-types";
import { comboIsActions, EVERY_LAYER } from "../../model/combos";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { ComboEditor } from "./ComboEditor";
import { useComboFocus } from "./useComboFocus";
import { usePropertiesTab } from "../properties/store";

const ESC = { Single: { Key: { Hid: "Escape" } } } as KeyAction;
const A = { Single: { Key: { Hid: "F12" } } } as KeyAction;
const seed: ComboDefinition = { Actions: { actions: [A], output: ESC, layers: EVERY_LAYER } };

function Focus() {
  const focus = useComboFocus();
  const tab = usePropertiesTab();
  return focus ? (
    <>
      <ComboEditor focus={focus} size={300} />
      <output data-testid="properties-tab">{tab ?? ""}</output>
    </>
  ) : null;
}

async function open(combo: ComboDefinition): Promise<Mounted> {
  const page = await mountWorkbench(<Focus />, { board: { ...glove80Board, seedCombos: [combo] }, mode: "draft" });
  await page.dispatch({ type: "select", selection: { type: "combo", index: 0 } });
  return page;
}

describe("a combo's triggers", () => {
  it("takes an action from the picker as a trigger, and removes one", async () => {
    const page = await open(seed);
    await page.click(page.page.querySelector('[data-testid="combo-add-trigger"]')!);
    // The picker opens with plain keys; take the first tile that is not already a trigger.
    const tile = page.page.querySelector<HTMLElement>("[data-tile]");
    expect(tile).not.toBeNull();
    await page.click(tile!);
    const stored = page.state().want.combos[0];
    expect(comboIsActions(stored) && stored.Actions.actions.length).toBe(2);
    expect(page.page.querySelectorAll('[data-testid="combo-trigger"]').length).toBe(2);
    await page.click(page.page.querySelectorAll<HTMLElement>('[data-testid="combo-trigger"] button')[1]);
    const after = page.state().want.combos[0];
    expect(comboIsActions(after) && after.Actions.actions).toEqual([A]);
  });

  it("offers no trigger list to a combo that matches places", async () => {
    const page = await open({ Positions: { positions: [{ row: 1, col: 0 }, { row: 1, col: 1 }], output: ESC, layers: EVERY_LAYER } });
    expect(page.page.querySelector('[data-testid="combo-add-trigger"]')).toBeNull();
  });

  it("links to the chord window in Layout properties", async () => {
    const page = await open(seed);
    await page.click(page.page.querySelector('[data-testid="combo-window-link"]')!);
    expect(page.page.querySelector('[data-testid="properties-tab"]')!.textContent).toBe("options");
  });
});
