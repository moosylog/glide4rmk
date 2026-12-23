// @vitest-environment happy-dom
// The panel under the board under Lights, clicked: a key gets a light, Paint
// gives it to others, and it works on an opened file with no keyboard.

import { PREFERENCES } from "../preferences";
import { act } from "react";
import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { BoardEditor } from "./BoardEditor";

const screen = (
  <>
    <KeymapCenter />
    <BoardEditor size={310} />
  </>
);
const cells = (page: Mounted) => page.state().want.scenes.filter((cell) => cell.layer === 0);
const colour = { Solid: { color: { r: 239, g: 68, b: 68 } } };

async function lit(options: Parameters<typeof mountWorkbench>[1]) {
  const page = await mountWorkbench(screen, options);
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(/^Effects $/));
  return page;
}

describe("the Lights panel's Per-key RGB tab", () => {
  it("replaces the key editor on a light tab and gives the clicked key a colour, on an opened file", async () => {
    const page = await lit({ fixture: "plain", mode: "live" });
    await page.click(page.button(/Per-key RGB/));
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    expect(cells(page).map((cell) => cell.effect)).toEqual([colour]);
    expect(page.shows("Showing: Layer colors") || page.shows("Showing: Layer scenes")).toBe(true);
    await page.click(page.button(/^Blink $/));
    expect(cells(page)[0].effect).toHaveProperty("Blink");
    await page.click(page.button(/^(No colour|Layer below) $/));
    expect(cells(page)).toEqual([]);
    await page.click(page.button(/Keycode/));
    expect(page.shows("Keycode")).toBe(true);
  });

  it("leaves the key tabs' board without any light: no colour, tab, button or menu swatch", async () => {
    const page = await lit({ fixture: "plain", mode: "live" });
    await page.click(page.button(/Per-key RGB/));
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    await page.click(page.button(/Keycode/));
    expect(page.page.innerHTML).not.toContain("rgb(239 68 68)");
    expect(page.shows("Key lighting") || page.shows("Key light")).toBe(false);
    expect(page.page.querySelector('[aria-label="Hide lights"], [aria-label="Show lights"]')).toBeNull();
    act(() => {
      page.canvasKey(0, 0).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 2 }));
    });
    expect(document.body.querySelector('[title="#EF4444"]')).toBeNull();
    expect(page.shows("Paste style")).toBe(false);
  });

  it("paints other keys with the key's light", async () => {
    const page = await lit({ board: { ...glove80Board, seedScenes: [] }, mode: "draft" });
    await page.click(page.button(/Per-key RGB/));
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    await page.click(page.button(/Paint/));
    await page.click(page.canvasKey(0, 1));
    await page.click(page.canvasKey(0, 2));
    expect(cells(page)).toHaveLength(3);
  });
});

describe("one list of tabs", () => {
  const open = (page: Mounted) => page.page.querySelector('[role="tab"][aria-selected="true"]')!.textContent;

  it("keeps the tab you click with a key chosen, and the lights card to the light tabs", async () => {
    const page = await mountWorkbench(screen, { board: glove80Board, mode: "draft" });
    await page.dispatch({ type: "show", layer: 0 });
    expect([...page.page.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual([
      "Keycode", "Activate layer", "Behaviors", "Effects", "Per-key RGB", "Indicators", "Key appearance",
    ]);
    expect([...page.page.querySelectorAll("[data-tab-heading]")].map((heading) => heading.textContent)).toEqual(["Keymap", "RGB", "Editor only"]);
    expect(page.page.querySelector('[role="switch"]')).toBeNull();
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button(/^Effects $/));
    expect(open(page)).toBe("Effects");
    expect(page.shows("Brightness")).toBe(true);
    await page.click(page.button(/Activate layer/));
    expect(open(page)).toBe("Activate layer");
    expect(page.page.querySelector('[role="switch"]')).toBeNull();
  });
});

describe("the way back to the whole keyboard", () => {
  const onAll = (page: Mounted) => page.page.querySelector('[role="tab"][aria-selected="true"]')!.textContent;

  it.each([
    ["the labelled button", (page: Mounted) => page.click(page.button(/Whole keyboard/))],
    ["the ×", (page: Mounted) => page.click(page.button(/Done with this key/))],
    ["Escape", (page: Mounted) => page.key("Escape")],
    ["the empty board", (page: Mounted) => page.click(page.canvasKey(0, 0).closest("svg")!)],
  ])("is %s", async (_name, leave) => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    await page.click(page.button(/Per-key RGB/));
    await page.click(page.canvasKey(0, 0));
    expect(onAll(page)).toBe("Per-key RGB");
    await page.click(page.canvasKey(0, 1));
    expect(page.state().view.selection).toMatchObject({ row: 0, col: 1 });
    await leave(page);
    expect(page.state().view.selection).toBeNull();
    expect(onAll(page)).toBe("Effects");
    expect(page.page.querySelector("[data-lights-back]")).toBeNull();
  });

  it("shows the chosen key's card on Per-key RGB and Indicators, not on Effects", async () => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    await page.click(page.button(/Per-key RGB/));
    await page.click(page.canvasKey(0, 0));
    const card = () => page.page.querySelector('[aria-label="Done with this key"]');
    expect(card()).not.toBeNull();
    await page.click(page.button(/Indicators/));
    expect(card()).not.toBeNull();
    await page.click(page.button(/^Effects $/));
    expect(card()).toBeNull();
    expect(page.page.querySelector("[data-lights-back]")).toBeNull();
    expect(page.state().view.selection).not.toBeNull();
  });
});

describe("the Lights panel's Effects tab", () => {
  it("takes a click on a key as a key press: no key is chosen and the tab stays", async () => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    await page.click(page.canvasKey(0, 0));
    expect(page.state().view.selection).toBeNull();
    expect(page.page.querySelector('[role="tab"][aria-selected="true"]')!.textContent).toBe("Effects");
  });

  it("store an effect and a second effect as they are picked, on an opened file, with no Apply", async () => {
    const page = await lit({ fixture: "plain", mode: "draft" });
    const before = page.state().want.extension?.effect;
    await page.click(page.button(/^Flow/));
    expect(page.state().want.extension?.effect).not.toBe(before);
    await page.click([...page.page.querySelectorAll<HTMLElement>("[data-second-effect] button")].find((each) => each.textContent?.startsWith("Reactive"))!);
    expect(page.state().want.extensionOverlay).toBeDefined();
    expect(page.shows("Apply to the layout")).toBe(false);
    expect(page.shows("Flow + Reactive")).toBe(true);
  });

  it("take a dragged brightness only when the slider is let go, and Undo takes it back", async () => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    const slider = page.page.querySelector<HTMLInputElement>('input[type="range"]')!;
    const stored = () => page.state().want.lightingState?.output_brightness;
    const before = stored();
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await page.run(async () => {
      slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      for (const value of ["90", "60", "30"]) {
        set.call(slider, value);
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    expect(slider.value).toBe("30");
    expect(stored()).toBe(before);
    await page.run(async () => void slider.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })));
    expect(stored()).toBe(30);
    await page.run(() => page.bench.io.travel("undo"));
    expect(stored()).toBe(before);
  });

  it("keep Lights and brightness beside every tab", async () => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    for (const tab of [/^Effects $/, /Indicators/, /Per-key RGB/]) {
      await page.click(page.button(tab));
      expect(page.shows("Brightness")).toBe(true);
    }
  });
});

describe("dark and light keys", () => {
  it("draws the Lights board with dark caps until Light caps is picked beside it", async () => {
    const page = await lit({ fixture: "plain", mode: "draft" });
    const cap = () => page.canvasKey(0, 0).querySelector(".key-cap")!.getAttribute("fill");
    expect(cap()).toBe("var(--color-pom-dark)");
    await page.click(page.button("Light caps"));
    expect(cap()).toBe("var(--color-pom)");
    await page.click(page.button("Dark caps"));
    expect(PREFERENCES.litKeys.get()).toBe("dark");
  });
});

describe("lights switched off", () => {
  it("are not shown on the board, at once and after a key is clicked", async () => {
    const page = await lit({ board: glove80Board, mode: "draft" });
    await page.click(page.page.querySelector<HTMLElement>('[role="switch"]')!);
    expect(page.shows("The lights are off.")).toBe(true);
    await page.click(page.canvasKey(0, 0));
    expect(page.shows("The lights are off.")).toBe(true);
  });
});

describe("status lights", () => {
  const row = (page: Mounted) => page.page.querySelector<HTMLElement>("[data-status-row]");

  it("are set on the clicked key, listed on Indicators and removed there, on an opened file", async () => {
    const page = await lit({ fixture: "plain", mode: "live" });
    await page.click(page.button(/Indicators/));
    expect(page.shows("Click a key, then choose what it shows")).toBe(true);
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button(/^Caps Lock $/));
    expect(page.state().want.runtimeConditionalScenes.length).toBeGreaterThan(0);
    expect(page.button(/^Caps Lock $/).getAttribute("aria-pressed")).toBe("true");
    await page.click(page.button(/^Num Lock $/));
    await page.click(page.button(/Indicators/));
    expect(row(page)?.textContent).toContain("Num Lock");
    await page.click(page.button(/Remove the status light of/));
    expect(page.state().want.runtimeConditionalScenes).toEqual([]);
    expect(row(page)).toBeNull();
  });

  it("stay on Indicators when a key or a row is clicked, with the rules closed at the bottom", async () => {
    const page = await lit({ board: { ...glove80Board, seedRuntimeConditionalScenes: [] }, mode: "draft" });
    await page.click(page.button(/Indicators/));
    await page.click(page.canvasKey(0, 1));
    await page.click(page.button(/^USB $/));
    await page.click(page.button(/Done with this key/));
    await page.click(page.button(/Indicators/));
    await page.click(row(page)!);
    expect(page.page.querySelector("[data-lights-status]")).not.toBeNull();
    expect(page.button(/^USB $/).getAttribute("aria-pressed")).toBe("true");
    const rules = page.page.querySelector<HTMLDetailsElement>("[data-rules]")!;
    expect(rules.open).toBe(false);
    expect(rules.textContent).toMatch(/Add (status light|rule)/);
  });
});
