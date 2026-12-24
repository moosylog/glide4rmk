// @vitest-environment happy-dom
// The layers' lights (ADR 0068, 0119): one layer's lights cleared after asking
// and copied to another layer from its ⋮ menu in the layer list, and lights on a
// slot the list does not show cleared from the Colors tab; on the simulated
// Glove80, the Go60 and the plain Glove80 file; the message says where each
// change went.

import { describe, expect, it } from "vitest";
import type { LightingEffect } from "../../model/lighting-types";
import { memorySession, type BoardSpec } from "../../session/mock/board";
import { glove80Board } from "../../session/mock/glove80";
import { offlineBoard } from "../../session/offline/board";
import { mountWorkbench, type Mounted, type MountOptions } from "../../test/mount";
import { MessageHost } from "../shared/messages/MessageHost";
import { getMessages } from "../shared/messages/store";
import { SidePanel } from "../sidepanel/SidePanel";
import { LayerLightsSection } from "./LayerLightsSection";
import { layerName } from "../../model/layer-names";
import { layerMetadataOf } from "../../workbench/wanted";
import { termFor } from "../shared/terms";

const red: LightingEffect = { Solid: { color: { r: 200, g: 0, b: 0 } } };
const go60 = offlineBoard("go60");
const BOARDS: Array<[string, BoardSpec, number]> = [
  ["Glove80", glove80Board, 34],
  ["Go60", go60, go60.topology!.leds[0].id],
];

const menuItems = () => [...document.querySelectorAll<HTMLElement>("[role=menuitem]")];
const entry = (label: string) => menuItems().find((one) => one.firstChild?.textContent === label);
/** Opens a layer's ⋮ menu in the list. */
const openMenu = (page: Mounted, layer: number) => page.click(page.page.querySelector(`[data-row="${layer}"] button[title^="Layer actions"]`)!);
const closeMenu = (page: Mounted) => page.run(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
/** The Copy lights to… menu's entry for a layer. */
const menuItem = (page: Mounted, layer: number) => entry(layerName(layerMetadataOf(page.state()), layer))!;
/** Picks Copy or Clear lights… from a layer's ⋮ menu. */
async function action(page: Mounted, layer: number, name: "clear" | "copy") {
  await openMenu(page, layer);
  await page.click(entry(termFor(name === "clear" ? "rgb.clearLights" : "rgb.copyLights", "technical"))!);
}
async function offersLights(page: Mounted, layer: number) {
  await openMenu(page, layer);
  const found = entry(termFor("rgb.clearLights", "technical")) !== undefined;
  await closeMenu(page);
  return found;
}
const lastToast = () => getMessages().toasts.at(-1)?.text;
const cellsOn = (page: Mounted, layer: number) => page.state().want.scenes.filter((cell) => cell.layer === layer);

function open(where: MountOptions) {
  return mountWorkbench(
    <>
      <SidePanel />
      <LayerLightsSection />
      <MessageHost />
    </>,
    where,
  );
}

/** Lights `led` on `layer`, and only that, after clearing every layer. */
async function lightOnly(page: Mounted, layer: number, led: number) {
  await page.run(() => page.bench.io.apply("clear_scene_cells", {}));
  await page.run(() => page.bench.io.apply("set_layer_lights", { layer, cells: [{ led, effect: red }] }));
  await page.until(() => cellsOn(page, layer).length === 1, "the layer lit");
}

describe.each(BOARDS)("Layer lights on the %s", (_, board, led) => {
  it("clears one layer after asking, on the keyboard, and leaves the others", async () => {
    const page = await open({ board: memorySession(board, "mock"), mode: "live" });
    await lightOnly(page, 0, led);
    await page.run(() => page.bench.io.apply("set_layer_lights", { layer: 1, cells: [{ led, effect: red }] }));
    await action(page, 0, "clear");
    await page.click(page.button("Clear lights"));
    await page.until(() => cellsOn(page, 0).length === 0, "layer 0's cells gone");
    expect(cellsOn(page, 1)).toHaveLength(1);
    const stored = await page.bench.session.lighting.scenes.readScenes();
    expect(stored.map((cell) => cell.layer)).toEqual([1]);
    expect(await offersLights(page, 0)).toBe(false);
    expect(lastToast()).toMatch(/cleared on the keyboard$/);
  });

  it("copies a layer's lights to another, asking before it replaces any", async () => {
    const page = await open({ board: memorySession(board, "mock"), mode: "draft" });
    await lightOnly(page, 0, led);
    await action(page, 0, "copy");
    await page.click(menuItem(page, 1));
    await page.until(() => cellsOn(page, 1).length === 1, "layer 1 lit");
    expect(cellsOn(page, 1)[0].led_id).toBe(led);
    expect(lastToast()).toMatch(/copied to .* in the draft: press Send$/);

    // Layer 1 now has a light: copying onto it asks first; Cancel keeps it.
    await page.run(() => page.bench.io.apply("set_layer_lights", { layer: 0, cells: [] }));
    await page.run(() => page.bench.io.apply("set_layer_lights", { layer: 2, cells: [{ led, effect: red }, { led: led + 1, effect: red }] }));
    await page.until(() => cellsOn(page, 2).length === 2, "layer 2 lit");
    await action(page, 2, "copy");
    await page.click(menuItem(page, 1));
    await page.click(page.button("Cancel"));
    expect(cellsOn(page, 1)).toHaveLength(1);
  });

});

describe("Layer lights in a file", () => {
  it("clears lights on a slot the layer list does not show, from the Colors tab", async () => {
    const page = await open({ fixture: "plain", mode: "draft" });
    const slot = layerMetadataOf(page.state())!.findIndex((each) => !each.occupied);
    await lightOnly(page, slot, 34);
    expect(page.page.querySelector(`[data-row="${slot}"]`)).toBeNull();
    await page.click(page.page.querySelector(`[data-hidden-lights="${slot}"] button`)!);
    await page.click(page.button("Clear lights"));
    await page.until(() => cellsOn(page, slot).length === 0, "the hidden slot's cells gone");
    expect(page.page.querySelector("[data-hidden-lights]")).toBeNull();
  });

  it("clears a layer of the plain Glove80 file, in the layout", async () => {
    const page = await open({ fixture: "plain", mode: "draft" });
    await lightOnly(page, 1, 34);
    await action(page, 1, "clear");
    await page.click(page.button("Clear lights"));
    await page.until(() => cellsOn(page, 1).length === 0, "the cells gone");
    expect(lastToast()).toMatch(/cleared in the layout$/);
  });
});
