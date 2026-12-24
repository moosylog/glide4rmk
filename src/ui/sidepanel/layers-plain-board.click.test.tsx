// @vitest-environment happy-dom
// A keyboard without a touchpad or lights moves, deletes, adds and pastes
// layers from the panel's menu, and after Send the keyboard holds every key,
// combo and name that goes with them; on a Glove80 and a Go60 the touchpads'
// per-layer settings still move along.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComboDefinition, KeyAction } from "../../model/action-types";
import { defaultPointingMode } from "../../model/pointing";
import { plain36Board } from "../../session/mock/plain36";
import { isDisabled, mountWorkbench, type Mounted } from "../../test/mount";
import { speak } from "../../test/voices";
import { MessageHost } from "../shared/messages/MessageHost";
import { resetMessages } from "../shared/messages/store";
import { SidePanel } from "./SidePanel";

const mo = (layer: number): KeyAction => ({ Single: { LayerOn: layer } });
const key = (code: string): KeyAction => ({ Single: { Key: { Hid: code as never } } });
/** A combo on the Numbers layer that turns it on. */
const combo = (layer: number): ComboDefinition => ({ Actions: { actions: [key("J"), key("K")], output: mo(layer), layers: 1 << layer } });
/** The base layer's two keys that turn on a layer: the layer-tap on B (row 2, column 4) and the key at column 7. */
const LAYER_TAP = 2 * 12 + 4;
const MOMENTARY = 2 * 12 + 7;

let clipboard = "";
beforeEach(() => {
  clipboard = "";
  resetMessages();
  speak("technical");
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(async (text: string) => void (clipboard = text));
  vi.spyOn(navigator.clipboard, "readText").mockImplementation(async () => clipboard);
});
afterEach(() => vi.restoreAllMocks());

const item = (label: string) => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")].find((one) => one.querySelector("span")?.textContent === label)!;

async function choose(page: Mounted, layer: string, action: string) {
  await page.click(page.button(`Layer actions for ${layer}`));
  await page.until(() => item(action) !== undefined, `the menu of ${layer}`);
  expect(isDisabled(item(action)), `${action} of ${layer}`).toBe(false);
  await page.click(item(action));
}

/** The keyboard after Send: its layer names in use, the base layer's two layer keys and the combo. */
async function sent(page: Mounted) {
  await page.run(() => page.bench.io.applyBatch());
  const { session } = page.bench;
  const slots = await Promise.all([0, 1, 2].map((layer) => session.keymap.getLayerMetadata(layer)));
  const base = (await session.keymap.readAll()).find(({ layer }) => layer === 0)!.actions;
  return {
    names: slots.filter((slot) => slot.occupied).map((slot) => slot.name),
    layerTap: base[LAYER_TAP],
    momentary: base[MOMENTARY],
    combo: (await session.combos.readAll())[0],
  };
}

const tap = (layer: number): KeyAction => ({ TapHold: [{ Key: { Hid: "B" } }, { LayerOn: layer }, 255] });

describe("layers on a keyboard without a touchpad or lights", () => {
  it("moves, deletes, adds and pastes them, with keys, combos and names following", async () => {
    const page = await mountWorkbench(
      <>
        <SidePanel />
        <MessageHost />
      </>,
      { board: { ...plain36Board, seedCombos: [combo(1)] }, mode: "draft" },
    );
    const names = () => page.state().want.metadata.filter((slot) => slot.occupied).map((slot) => slot.name);

    await choose(page, "System", "Move up");
    await page.until(() => names()[1] === "System", "the move");
    expect(await sent(page)).toEqual({ names: ["Base", "System", "Numbers"], layerTap: tap(2), momentary: mo(1), combo: combo(2) });

    await choose(page, "System", "Move down");
    await page.until(() => names()[2] === "System", "the move back");
    expect(await sent(page)).toEqual({ names: ["Base", "Numbers", "System"], layerTap: tap(1), momentary: mo(2), combo: combo(1) });

    // A layer a key still turns on stays, so that key lets go of System first (Guard asks).
    void page.bench.io.setKey(0, 2, 7, key("A"));
    await page.until(() => document.body.textContent!.includes("cuts off System"), "Guard's question");
    await page.click(page.button("Approve"));
    await choose(page, "System", "Move up");
    await page.until(() => names()[1] === "System", "the second move");
    await choose(page, "System", "Delete");
    await page.click(page.button("Delete layer"));
    await page.until(() => names().length === 2, "the delete");
    expect(await sent(page)).toEqual({ names: ["Base", "Numbers"], layerTap: tap(1), momentary: key("A"), combo: combo(1) });

    await page.click(page.button("+ Add layer"));
    await page.until(() => names().length === 3, "the new layer");
    await page.key("Escape", {}, page.page.querySelector('[aria-label="Layer name"]')!);
    expect((await sent(page)).names).toEqual(["Base", "Numbers", "Layer 2"]);

    await choose(page, "Layer 2", "Delete");
    await page.click(page.button("Delete layer"));
    await page.until(() => names().length === 2, "room for a paste");
    await choose(page, "Numbers", "Copy layer");
    await choose(page, "Base", "Paste layer");
    await page.until(() => names().length === 3, "the paste");
    const after = await sent(page);
    expect(after.names).toHaveLength(3);
    expect(after.names.slice(0, 2)).toEqual(["Base", "Numbers"]);
    expect(after.layerTap).toEqual(tap(1));
    expect(after.combo).toEqual(combo(1));
    const layers = await page.bench.session.keymap.readAll();
    expect(layers.find(({ layer }) => layer === 2)!.actions).toEqual(layers.find(({ layer }) => layer === 1)!.actions);
  });
});

/** The names of the layers a touchpad does something else on. */
const padLayers = (page: Mounted) => {
  const { metadata, pointing } = page.state().want;
  return pointing!.overrides.slice(0, pointing!.override_count).map(({ layer }) => metadata[layer].name);
};

describe("layers on a keyboard with a touchpad", () => {
  for (const [name, options] of [
    ["Glove80", { fixture: "plain" as const }],
    ["Go60", { fixture: "go60-ignition" as const }],
  ] as const) {
    it(`takes the touchpad's settings along (${name})`, async () => {
      const page = await mountWorkbench(<SidePanel />, { ...options, mode: "draft" });
      const moved = page.state().want.metadata[1].name;
      // One touchpad (a Glove80's module has none until set up), doing something else on layer 1.
      const device = { device_id: 0, mode: defaultPointingMode("Cursor") };
      const override = { ...device, layer: 1 };
      await page.run(() => page.bench.io.setPointing({ ...page.state().want.pointing!, device_count: 1, devices: [device], override_count: 1, overrides: [override] }));
      await page.run(() => page.bench.io.applyBatch());
      expect(padLayers(page)).toEqual([moved]);

      await choose(page, moved, "Move down");
      await page.until(() => page.state().want.metadata[2].name === moved, "the move");
      await page.run(() => page.bench.io.applyBatch());
      const held = await page.bench.session.pointing.get();
      expect(held.overrides.slice(0, held.override_count)).toEqual([{ ...override, layer: 2 }]);
      expect(padLayers(page)).toEqual([moved]);
    });
  }
});
