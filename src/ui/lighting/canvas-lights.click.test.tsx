// @vitest-environment happy-dom
// What lighting does on the keymap's canvas, clicked: who takes a press first
// (Effects, a Status card waiting for a key, selecting, Paint, then a plain
// press), what it adds to a key's look, its menu entries and what it shows
// around the board.

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { selectedKeys } from "../../model/key-selection";
import { cardsOnLayer } from "../../model/lighting/status-cards";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { lightView } from "../keymap/lightView";
import { BoardEditor } from "./BoardEditor";
import { statusStore } from "./status/statusStore";

const TABS = { effects: /^Effects $/, colors: /Per key/, status: /Indicators/ };
const place = (row: number, col: number) => ({ row, col });
const chosen = (page: Mounted) => selectedKeys(page.state().view.selection);
const ledAt = (page: Mounted, row: number, col: number) => page.bench.bundle.model.keys.find((key) => key.row === row && key.col === col)!.ledId!;
/** The LEDs with a color of their own on the layer shown. */
const painted = (page: Mounted) => page.state().want.scenes.filter((cell) => cell.layer === 0).map((cell) => cell.led_id).sort((a, b) => a - b);
const leds = (page: Mounted, ...places: Array<[number, number]>) => places.map(([row, col]) => ledAt(page, row, col)).sort((a, b) => a - b);
const capsLock = (page: Mounted) => cardsOnLayer(page.state().want.runtimeConditionalScenes, 0).get("caps_lock") ?? [];
const steps = (page: Mounted) => page.state().history.past.length;
const openTab = (page: Mounted) => page.page.querySelector('[role="tab"][aria-selected="true"]')!.textContent;
const board = (page: Mounted) => page.canvasKey(0, 0).closest("svg")!;
const menu = () => document.body.querySelector('[role="menu"]');

beforeEach(() => {
  vi.spyOn(navigator, "platform", "get").mockReturnValue("Win32");
});
afterEach(() => vi.restoreAllMocks());

/** The keymap and the panel under it on a Glove80 without lights of its own, on one light tab. */
async function open(tab: keyof typeof TABS) {
  const page = await mountWorkbench(
    <>
      <KeymapCenter />
      <BoardEditor size={310} />
    </>,
    { board: { ...glove80Board, seedScenes: [], seedRuntimeConditionalScenes: [] }, mode: "draft" },
  );
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(TABS[tab]));
  return page;
}

/** Color keys with Paint on, its light on the first key. */
async function painting() {
  const page = await open("colors");
  await page.click(page.canvasKey(0, 0));
  await page.click(page.button("#EF4444"));
  await page.click(page.button(/Paint/));
  expect(lightView.get().brush).not.toBeNull();
  return page;
}

/** The Status tab with the Caps Lock card waiting for a key. */
async function waiting() {
  const page = await open("status");
  await page.click(page.page.querySelector('[data-status-card="caps_lock"]')!);
  expect(statusStore.get().picking).toBe("assign");
  return page;
}

/** A right-click as a browser delivers it: the press, then the menu. */
async function rightClick(page: Mounted, row: number, col: number) {
  const at = { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 2 };
  await page.run(() => {
    page.canvasKey(row, col).dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 2, pointerId: 1, pointerType: "mouse" }));
    page.canvasKey(row, col).dispatchEvent(new MouseEvent("contextmenu", at));
  });
}

describe("a press on Effects", () => {
  it("only plays: no key is selected, with Ctrl or Enter either, and none is dragged", async () => {
    const page = await open("effects");
    const before = page.state().want.layers;
    await page.click(page.canvasKey(0, 1));
    await page.click(page.canvasKey(0, 1), { ctrl: true });
    await page.key("Enter", {}, page.canvasKey(0, 1));
    expect(chosen(page)).toEqual([]);
    await page.drag(page.canvasKey(0, 0), page.canvasKey(0, 1));
    expect(page.state().want.layers).toBe(before);
  });

  it("moves nothing with Space either: no key is picked up, nor offered", async () => {
    const page = await open("effects");
    const before = page.state().want.layers;
    await page.key(" ", {}, page.canvasKey(0, 0));
    expect(page.shows("Picked up")).toBe(false);
    await page.key(" ", {}, page.canvasKey(0, 1));
    expect(page.state().want.layers).toBe(before);
    expect(page.canvasKey(0, 0).getAttribute("aria-label")).not.toContain("Space");
    await page.click(page.button(TABS.colors));
    expect(page.canvasKey(0, 0).getAttribute("aria-label")).toContain("Press Space to pick it up");
  });

  it("selects nothing with Space: Ctrl, ⌘ or Shift held, or Select left on from Colors", async () => {
    const page = await open("colors");
    await page.click(page.button("Select"));
    await page.click(page.button(TABS.effects));
    expect(lightView.get().selecting).toBe(true);
    await page.key(" ", {}, page.canvasKey(0, 1));
    expect(chosen(page)).toEqual([]);
    await page.run(() => lightView.setSelecting(false));
    for (const held of [{ ctrl: true }, { meta: true }, { shift: true }]) await page.key(" ", held, page.canvasKey(0, 1));
    expect(chosen(page)).toEqual([]);
  });

  it("leaves a key picked up on another tab where it is: a click or Space does nothing to the move, Escape cancels it", async () => {
    const page = await open("colors");
    const before = page.state().want.layers;
    await page.key(" ", {}, page.canvasKey(0, 0));
    await page.click(page.button(TABS.effects));
    expect(page.shows("Picked up")).toBe(true);
    await page.click(page.canvasKey(0, 1));
    expect(page.shows("Picked up")).toBe(true);
    await page.key(" ", {}, page.canvasKey(0, 1));
    expect(page.shows("Picked up")).toBe(true);
    expect(page.state().want.layers).toBe(before);
    await page.key("Escape", {}, page.canvasKey(0, 0));
    expect(page.shows("Picked up")).toBe(false);
  });

  it("says of a key picked up on another tab only that Escape cancels, whichever key has the focus", async () => {
    const page = await open("colors");
    await page.key(" ", {}, page.canvasKey(0, 0));
    expect(page.shows("press Space to swap")).toBe(true);
    await page.click(page.button(TABS.effects));
    const pill = () => page.page.querySelector('[aria-live="polite"].rounded-full')!.textContent;
    expect(pill()).toMatch(/^Picked up .+: press Escape to cancel$/);
    const said = pill();
    await page.run(() => (page.canvasKey(0, 1) as SVGElement).focus());
    expect(pill()).toBe(said);
    await page.click(page.button(TABS.colors));
    expect(pill()).toMatch(/^Press Space to swap/);
  });

  it("still opens the key menu with the other button", async () => {
    const page = await open("effects");
    await rightClick(page, 0, 1);
    expect(menu()).not.toBeNull();
  });
});

describe("a Status card waiting for a key", () => {
  it("takes the press before selecting does, Ctrl held or Select on", async () => {
    const page = await waiting();
    await page.run(() => lightView.setSelecting(true));
    await page.click(page.canvasKey(1, 0), { ctrl: true });
    expect(capsLock(page)).toEqual(leds(page, [1, 0]));
    expect(chosen(page)).toEqual([place(1, 0)]);
  });

  it("takes Enter too, and ends a move from the keyboard", async () => {
    const page = await waiting();
    await page.key("Enter", {}, page.canvasKey(1, 0));
    expect(capsLock(page)).toEqual(leds(page, [1, 0]));
    await page.key(" ", {}, page.canvasKey(0, 0));
    expect(page.shows("Picked up")).toBe(true);
    await page.click(page.page.querySelector('[data-status-card="num_lock"]')!);
    await page.click(page.canvasKey(2, 0));
    expect(page.shows("Picked up")).toBe(false);
  });

  it("leaves a right-click to the key menu and goes on waiting", async () => {
    const page = await waiting();
    await rightClick(page, 1, 0);
    expect(menu()).not.toBeNull();
    expect(capsLock(page)).toEqual([]);
    expect(statusStore.get().picking).toBe("assign");
  });

  it("ends on the empty board, which then does no more: the selection and the tab stay", async () => {
    const page = await waiting();
    await page.dispatch({ type: "select", selection: { type: "key", row: 3, col: 0 } });
    await page.run(() => lightView.setSelecting(true));
    await page.click(board(page));
    expect(statusStore.get().picking).toBeNull();
    expect(lightView.get().selecting).toBe(false);
    expect(chosen(page)).toEqual([place(3, 0)]);
    expect(openTab(page)).toBe("Indicators");
    // The next press on it is the way back.
    await page.click(board(page));
    expect(chosen(page)).toEqual([]);
    expect(openTab(page)).toBe("Effects");
  });

  it("gathering a battery's keys, moves no key by a drag, even with Select turned off", async () => {
    const page = await open("status");
    await page.click(page.page.querySelector('[data-status-card="battery:0"]')!);
    expect(statusStore.get().picking).toBe("keys");
    await page.run(() => lightView.setSelecting(false));
    const before = page.state().want.layers;
    await page.drag(page.canvasKey(1, 0), page.canvasKey(2, 0));
    expect(page.state().want.layers).toBe(before);
  });

  it("takes a press that turns into a drag: the light is set, and no key moves", async () => {
    const page = await waiting();
    const before = page.state().want.layers;
    await page.drag(page.canvasKey(1, 0), page.canvasKey(2, 0));
    expect(capsLock(page)).toEqual(leds(page, [1, 0]));
    expect(page.state().want.layers).toBe(before);
    // Only that press: the next drag swaps as ever.
    await page.drag(page.canvasKey(1, 0), page.canvasKey(2, 0));
    expect(page.state().want.layers).not.toBe(before);
  });

  it("so does a rule's Choose on the board", async () => {
    const page = await open("status");
    await page.click(page.button("Add rule"));
    await page.click(page.button("Choose on the board"));
    const before = page.state().want.layers;
    await page.drag(page.canvasKey(2, 0), page.canvasKey(3, 0));
    expect(page.state().want.runtimeConditionalScenes.map((rule) => rule.cell.led_id)).toEqual(leds(page, [2, 0]));
    expect(page.state().want.layers).toBe(before);
  });

  it("waiting for none, a press selects, and the key is chosen on the board", async () => {
    const page = await open("status");
    await page.run(() => statusStore.set({ byCard: true }));
    await page.click(page.canvasKey(1, 0));
    expect(chosen(page)).toEqual([place(1, 0)]);
    expect(statusStore.get().byCard).toBe(false);
  });
});

describe("Paint", () => {
  it("comes after selecting: Ctrl or Shift with a click selects and paints nothing", async () => {
    const page = await painting();
    await page.click(page.canvasKey(0, 2), { ctrl: true });
    expect(chosen(page)).toEqual([place(0, 0), place(0, 2)]);
    await page.click(page.canvasKey(0, 4), { shift: true });
    expect(chosen(page)).toContainEqual(place(0, 3));
    expect(painted(page)).toEqual(leds(page, [0, 0]));
  });

  it("comes before a plain press: the key is painted, and the selection stays", async () => {
    const page = await painting();
    await page.click(page.canvasKey(0, 1));
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1]));
    expect(chosen(page)).toEqual([place(0, 0)]);
  });

  it("paints every key a drag crosses in one Undo step, and moves none", async () => {
    const page = await painting();
    const [layers, before] = [page.state().want.layers, steps(page)];
    await page.drag(page.canvasKey(0, 1), page.canvasKey(0, 3), { crossing: [page.canvasKey(0, 2)] });
    await page.wait(5);
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1], [0, 2], [0, 3]));
    expect(page.state().want.layers).toBe(layers);
    expect(steps(page)).toBe(before + 1);
    await page.run(() => page.bench.io.travel("undo"));
    expect(painted(page)).toEqual(leds(page, [0, 0]));
  });

  it("started off the keys moves the board: nothing is painted, and Paint and the tab stay", async () => {
    const page = await painting();
    const before = steps(page);
    await page.drag(board(page), page.canvasKey(0, 2), { crossing: [page.canvasKey(0, 1)] });
    await page.wait(5);
    expect(painted(page)).toEqual(leds(page, [0, 0]));
    expect(steps(page)).toBe(before);
    expect(openTab(page)).toBe("Per key");
    expect(lightView.get().brush).not.toBeNull();
    expect(chosen(page)).toEqual([]);
  });

  it("follows a finger as it does the mouse: every key crossed, in one Undo step", async () => {
    const page = await painting();
    const [layers, before] = [page.state().want.layers, steps(page)];
    await page.drag(page.canvasKey(0, 1), page.canvasKey(0, 3), { touch: true, crossing: [page.canvasKey(0, 2), board(page), page.canvasKey(0, 2)] });
    await page.wait(5);
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1], [0, 2], [0, 3]));
    expect(steps(page)).toBe(before + 1);
    expect(page.state().want.layers).toBe(layers);
    // Off the keys a finger moves the board (canvas/BoardWell.tsx): it paints nothing.
    await page.drag(board(page), page.canvasKey(1, 1), { touch: true, crossing: [page.canvasKey(1, 0)] });
    await page.wait(5);
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1], [0, 2], [0, 3]));
    expect(steps(page)).toBe(before + 1);
    await page.run(() => page.bench.io.travel("undo"));
    expect(painted(page)).toEqual(leds(page, [0, 0]));
  });

  it("left on, paints nothing on Effects, from a key or off the keys, and is still on back on Colors", async () => {
    const page = await painting();
    const [before, brush] = [steps(page), lightView.get().brush];
    await page.click(page.button(TABS.effects));
    await page.click(page.canvasKey(0, 1));
    await page.drag(page.canvasKey(0, 1), page.canvasKey(0, 3), { crossing: [page.canvasKey(0, 2)] });
    await page.drag(board(page), page.canvasKey(0, 2), { crossing: [page.canvasKey(0, 1)] });
    await page.drag(page.canvasKey(0, 1), page.canvasKey(0, 2), { touch: true });
    await page.wait(5);
    expect(painted(page)).toEqual(leds(page, [0, 0]));
    expect(steps(page)).toBe(before);
    await page.click(page.button(TABS.colors));
    expect(lightView.get().brush).toEqual(brush);
    await page.click(page.canvasKey(0, 1));
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1]));
  });

  it("leaves a right-click to the menu, and Enter to selecting", async () => {
    const page = await painting();
    await rightClick(page, 0, 1);
    expect(menu()).not.toBeNull();
    await page.key("Enter", {}, page.canvasKey(0, 2));
    expect(chosen(page)).toEqual([place(0, 2)]);
    expect(painted(page)).toEqual(leds(page, [0, 0]));
  });
});

describe("a key's look under Lights", () => {
  it("marks a light not sent yet on the light tabs, and not on the key tabs", async () => {
    const page = await open("colors");
    const marked = () => page.canvasKey(0, 0).querySelector(".key-edge[stroke-dasharray], .key-edge [stroke-dasharray]") !== null;
    expect(marked()).toBe(false);
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    expect(marked()).toBe(true);
    await page.click(page.button(/Keycode/));
    expect(marked()).toBe(false);
  });

  it("outlines a lock's own key on Status until the lock has its light", async () => {
    const page = await open("status");
    await page.run(() => page.bench.io.setKey(0, 1, 0, { Single: { Key: { Hid: "CapsLock" } } } as never));
    const outlined = () => page.page.querySelector('[data-suggested="1,0"]') !== null;
    expect(outlined()).toBe(true);
    await page.click(page.button(TABS.colors));
    expect(outlined()).toBe(false);
    await page.click(page.button(TABS.status));
    await page.click(page.canvasKey(1, 0));
    await page.click(page.page.querySelector('[data-status-card="caps_lock"]')!);
    expect(capsLock(page)).toEqual(leds(page, [1, 0]));
    expect(outlined()).toBe(false);
  });
});

describe("the key menu under Lights", () => {
  const swatch = () => menu()?.querySelector<HTMLElement>('[title="#EF4444"]') ?? null;

  it("gives every selected key the color picked, then closes", async () => {
    const page = await open("colors");
    await page.click(page.canvasKey(0, 0));
    await page.click(page.canvasKey(0, 1), { ctrl: true });
    await rightClick(page, 0, 1);
    await page.click(swatch()!);
    expect(painted(page)).toEqual(leds(page, [0, 0], [0, 1]));
    expect(menu()).toBeNull();
  });

  it("has its colors under the key's name, over Copy, and Paste style after Paste", async () => {
    const page = await open("effects");
    await rightClick(page, 0, 0);
    const text = menu()!.textContent!;
    const order = ["Presets", "Copy", "Paste", "Paste style", "Show details"].map((each) => text.indexOf(each));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});

describe("around the board under Lights", () => {
  it("has the keycaps switch in place of the hover card, on the light tabs only", async () => {
    const page = await open("colors");
    const hover = () => act(() => void page.canvasKey(0, 1).dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" })));
    const keycaps = () => page.shows("Light caps");
    const card = () => page.page.querySelector(".min-h-9[aria-hidden]");
    hover();
    expect([keycaps(), card()]).toEqual([true, null]);
    await page.click(page.button(/Keycode/));
    hover();
    expect(keycaps()).toBe(false);
    expect(card()).not.toBeNull();
  });

  it("leaves out the touch hint, which the key tabs show", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) => ({ matches: query === "(pointer: coarse)", addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
    );
    const page = await open("colors");
    const hint = () => page.page.querySelector('[aria-label="Hide this hint"]');
    expect(hint()).toBeNull();
    await page.click(page.button(/Keycode/));
    expect(hint()).not.toBeNull();
  });
});
