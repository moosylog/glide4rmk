// @vitest-environment happy-dom
// The Status tab's cards, clicked (ADR 0121): a set card never writes, an empty
// one puts its light on a key once, and a light is edited and deleted on the
// layer shown only.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { cardsOnLayer, slotColors, withCardKeys, withSlotColor } from "../../model/lighting/status-cards";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { LightsEditor } from "./LightsEditor";

const BLUE = { r: 0x3b, g: 0x82, b: 0xf6 };

async function open() {
  const page = await mountWorkbench(
    <>
      <KeymapCenter />
      <LightsEditor size={300} />
    </>,
    { board: { ...glove80Board, seedScenes: [], seedRuntimeConditionalScenes: [] }, mode: "draft" },
  );
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(/Indicators/));
  return page;
}

const rules = (page: Mounted) => page.state().want.runtimeConditionalScenes;
const keysOf = (page: Mounted, card: string, layer = 0) => cardsOnLayer(rules(page), layer).get(card) ?? [];
const card = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-status-card="${id}"]`)!;
const ledAt = (page: Mounted, row: number, col: number) => page.bench.bundle.model.keys.find((key) => key.row === row && key.col === col)!.ledId!;
const steps = (page: Mounted) => page.state().history.past.length;

describe("status light cards", () => {
  it("waits for one key when an empty card is clicked with none chosen, and assigns once", async () => {
    const page = await open();
    await page.click(card(page, "caps_lock"));
    expect(rules(page)).toEqual([]);
    await page.click(page.canvasKey(1, 0));
    expect(keysOf(page, "caps_lock")).toEqual([ledAt(page, 1, 0)]);
    expect(steps(page)).toBe(1);
    await page.click(page.canvasKey(2, 0));
    expect(keysOf(page, "caps_lock")).toEqual([ledAt(page, 1, 0)]);
  });

  it("puts an empty card's light on the key already chosen, but not on one a card chose", async () => {
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "caps_lock"));
    expect(keysOf(page, "caps_lock")).toEqual([ledAt(page, 1, 0)]);
    await page.click(card(page, "num_lock"));
    expect(keysOf(page, "num_lock")).toEqual([]);
    expect(keysOf(page, "caps_lock")).toHaveLength(1);
  });

  it("never writes when a set card is clicked", async () => {
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "caps_lock"));
    await page.click(page.canvasKey(2, 0));
    const before = rules(page);
    await page.click(card(page, "caps_lock"));
    expect(rules(page)).toBe(before);
    expect(page.state().view.selection).toMatchObject({ row: 1, col: 0 });
  });

  it("ends the wait on Escape, on the card again and on a change of layer", async () => {
    const page = await open();
    for (const cancel of [
      () => page.key("Escape"),
      () => page.click(card(page, "caps_lock")),
      () => page.dispatch({ type: "show", layer: 1 }),
    ]) {
      await page.dispatch({ type: "show", layer: 0 });
      await page.click(card(page, "caps_lock"));
      await cancel();
      await page.click(page.canvasKey(1, 0));
      expect(rules(page)).toEqual([]);
      await page.click(page.button(/Done with this key/));
      await page.click(page.button(/Indicators/));
    }
  });

  it("edits and deletes the same light on two layers independently", async () => {
    const page = await open();
    for (const layer of [0, 1]) {
      await page.dispatch({ type: "show", layer });
      await page.click(page.canvasKey(1, 0));
      await page.click(card(page, "caps_lock"));
    }
    await page.click(page.button("#3B82F6"));
    expect(slotColors(rules(page), 1, "caps_lock").get("on")).toEqual(BLUE);
    expect(slotColors(rules(page), 0, "caps_lock").get("on")).not.toEqual(BLUE);
    expect(card(page, "caps_lock").textContent).toContain("also on");
    await page.click(page.button(/Delete the Caps Lock light/));
    expect(keysOf(page, "caps_lock", 1)).toEqual([]);
    expect(keysOf(page, "caps_lock", 0)).toHaveLength(1);
  });

  it("gives a light another key in its colours, and removes one key or all", async () => {
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "caps_lock"));
    await page.click(page.button("#3B82F6"));
    await page.click(page.button("+ Add key"));
    await page.click(page.canvasKey(2, 0));
    expect(keysOf(page, "caps_lock")).toHaveLength(2);
    expect(card(page, "caps_lock").textContent).toContain("2 keys");
    await page.click(page.button(/Delete the Caps Lock, .* light/));
    expect(keysOf(page, "caps_lock")).toHaveLength(1);
    await page.click(page.button("+ Add key"));
    await page.click(page.canvasKey(3, 0));
    await page.click(page.button("Delete all"));
    expect(rules(page)).toEqual([]);
  });

  it("says what a light replaced on a key, and Undo brings it back", async () => {
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "caps_lock"));
    const before = rules(page);
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "num_lock"));
    expect(keysOf(page, "caps_lock")).toEqual([]);
    expect(keysOf(page, "num_lock")).toHaveLength(1);
    await page.run(() => page.bench.io.travel("undo"));
    expect(rules(page)).toEqual(before);
  });

  it("keeps a changed colour on its card", () => {
    const made = withCardKeys(withCardKeys([], 0, "bluetooth:1", [3]), 0, "usb", [4]);
    const changed = withSlotColor(withSlotColor(made, 0, "bluetooth:1", ["paired"], BLUE), 0, "usb", ["active"], null);
    expect([...cardsOnLayer(changed, 0).keys()].sort()).toEqual(["bluetooth:1", "usb"]);
  });
});

describe("status light settings where the panel is stacked", () => {
  const scrolled: string[] = [];
  const original = Element.prototype.scrollIntoView;
  /** Below Tailwind's `lg`, or not (ui/shared/use-phone.ts). */
  let narrow = true;
  beforeEach(() => {
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this.querySelector("[data-status-panel]")?.getAttribute("data-status-panel") ?? "");
    };
    narrow = true;
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) => ({ matches: narrow && query.includes("max-width: 1023px"), addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
    );
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
    vi.restoreAllMocks();
  });

  it("scrolls to them after a light is put on a key and when a set card is clicked, never while waiting", async () => {
    const page = await open();
    await page.click(card(page, "caps_lock"));
    expect(scrolled).toEqual([]);
    await page.click(page.canvasKey(1, 0));
    expect(scrolled).toEqual(["caps_lock"]);
    await page.click(card(page, "caps_lock"));
    expect(scrolled).toEqual(["caps_lock", "caps_lock"]);
    await page.click(page.button("+ Add key"));
    expect(scrolled).toHaveLength(2);
    await page.click(page.canvasKey(2, 0));
    expect(scrolled).toHaveLength(3);
    await page.click(card(page, "num_lock"));
    expect(scrolled).toHaveLength(3);
  });

  it("does not scroll on the wide layout", async () => {
    narrow = false;
    const page = await open();
    await page.click(page.canvasKey(1, 0));
    await page.click(card(page, "caps_lock"));
    await page.click(card(page, "caps_lock"));
    expect(scrolled).toEqual([]);
  });
});
