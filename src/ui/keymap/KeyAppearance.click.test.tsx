// @vitest-environment happy-dom
// The Appearance tab (ADR 0094), as GLIDE's: a key's colors, picture, label and
// note, set on the layer shown, drawn on the keyboard at once, one Undo step each.

import { describe, expect, it } from "vitest";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { iconData } from "../shared/keyface/keyIconData";
import { KeyEditor } from "./KeyEditor";
import { KeymapCenter } from "./KeymapCenter";

const Keymap = () => (
  <>
    <KeymapCenter />
    <KeyEditor />
  </>
);

/** TailorKey, its base layer, the Appearance tab, with the key at row 2 chosen. */
async function open({ chosen = true } = {}) {
  const page = await mountWorkbench(<Keymap />, { fixture: "tailorkey", mode: "draft" });
  await page.dispatch({ type: "show", layer: 0 });
  if (chosen) await page.click(page.canvasKey(2, 1));
  await page.click(page.button("Decorations"));
  return page;
}

const at = (row: number, col: number) => `0.${row * 14 + col}`;
const decorations = (page: Mounted) => page.state().notes.decorations;
const undo = (page: Mounted) => page.bench.io.travel("undo");
const field = <E extends HTMLElement>(page: Mounted, name: string) => page.page.querySelector<E>(`[aria-label="${name}"]`)!;
/** The `nth` swatch of that title: Background comes before Color. */
const swatch = (page: Mounted, hex: string, of: "Background" | "Color") => page.button(`${of} ${hex}`);

async function type(page: Mounted, name: string, text: string) {
  const input = field<HTMLInputElement>(page, name);
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await page.wait(0);
  input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  await page.wait(0);
}

describe("a key's appearance", () => {
  it("takes a background and a text color, draws them, and undoes each", async () => {
    const page = await open();
    await page.click(swatch(page, "#e5484d", "Background"));
    await page.click(swatch(page, "#0091ff", "Color"));
    expect(decorations(page)).toEqual({ [at(2, 1)]: { background: "#e5484d", color: "#0091ff" } });
    expect(page.page.innerHTML).toContain('fill="#e5484d"');

    await undo(page);
    expect(decorations(page)).toEqual({ [at(2, 1)]: { background: "#e5484d" } });
    await page.click(page.button("No background"));
    expect(decorations(page)).toEqual({});

    await page.click(swatch(page, "#e5484d", "Background"));
    // Another layer's same key has none.
    await page.dispatch({ type: "show", layer: 1 });
    expect(page.page.innerHTML).not.toContain('fill="#e5484d"');
    await page.unmount();
  });

  it("takes a label and a description, one Undo step each, and empty takes them off", async () => {
    const page = await open();
    await type(page, "label", "  Hello  ");
    await type(page, "description", "Says hello");
    expect(decorations(page)[at(2, 1)]).toEqual({ label: "Hello", description: "Says hello" });
    expect(page.page.textContent).toContain("Hello");
    await undo(page);
    expect(decorations(page)[at(2, 1)]).toEqual({ label: "Hello" });
    await type(page, "label", "");
    expect(decorations(page)).toEqual({});
    await page.unmount();
  });

  it("takes an icon from the picker, draws it, and takes it off", async () => {
    const page = await open();
    await page.click(page.button("Choose an icon"));
    await page.click(field(page, "fa-angle-double-up"));
    expect(decorations(page)[at(2, 1)]).toEqual({ icon: "fa-angle-double-up" });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    // The key itself draws it, not only the tile.
    expect(page.page.innerHTML.split(iconData("fa-angle-double-up")!.body.slice(0, 40)).length).toBeGreaterThan(2);
    await page.click(page.button("Remove the icon"));
    expect(decorations(page)).toEqual({});
    await undo(page);
    expect(decorations(page)[at(2, 1)]).toEqual({ icon: "fa-angle-double-up" });

    await page.click(page.button("fa-angle-double-up: click to change"));
    await page.key("Escape");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(page.state().view.selection).not.toBeNull();
    await page.unmount();
  });

  it("goes to every selected key, and the next key chosen keeps the tab", async () => {
    const page = await open();
    await page.click(page.canvasKey(2, 2), { shift: true });
    expect(page.shows("keys: changes apply to all of them")).toBe(true);
    await page.click(swatch(page, "#46a758", "Background"));
    expect(decorations(page)).toMatchObject({ [at(2, 1)]: { background: "#46a758" }, [at(2, 2)]: { background: "#46a758" } });
    await undo(page);
    expect(decorations(page)).toEqual({});
    await page.click(page.canvasKey(2, 3));
    expect(field(page, "label")).not.toBeNull();
    await page.unmount();
  });

  it("paints the colors on keys clicked or dragged over, one Undo step a stroke, until the tab is left", async () => {
    const page = await open({ chosen: false });
    expect(page.shows("Select a key on the keyboard first")).toBe(true);
    await page.click(swatch(page, "#f76b15", "Background"));
    await page.click(page.button("Paint"));
    await page.drag(page.canvasKey(2, 1), page.canvasKey(2, 2));
    await page.wait(1);
    expect(decorations(page)).toEqual({ [at(2, 1)]: { background: "#f76b15" }, [at(2, 2)]: { background: "#f76b15" } });
    await undo(page);
    expect(decorations(page)).toEqual({});

    await page.click(page.button("Keycode"));
    await page.click(page.canvasKey(2, 3));
    expect(decorations(page)).toEqual({});
    await page.unmount();
  });

  it("paints every key a finger is dragged over, in one Undo step", async () => {
    const page = await open({ chosen: false });
    await page.click(swatch(page, "#f76b15", "Background"));
    await page.click(page.button("Paint"));
    const before = page.state().history.past.length;
    await page.drag(page.canvasKey(2, 1), page.canvasKey(2, 3), { touch: true, crossing: [page.canvasKey(2, 2)] });
    await page.wait(1);
    const background = "#f76b15";
    expect(decorations(page)).toEqual({ [at(2, 1)]: { background }, [at(2, 2)]: { background }, [at(2, 3)]: { background } });
    expect(page.state().history.past.length).toBe(before + 1);
    await undo(page);
    expect(decorations(page)).toEqual({});
    await page.unmount();
  });

  it("can hide colors, icons and labels on the keyboard", async () => {
    const page = await open();
    await page.click(swatch(page, "#8e4ec6", "Background"));
    await page.click(page.button("Shown"));
    expect(page.page.innerHTML).not.toContain('fill="#8e4ec6"');
    await page.click(page.button("Hidden"));
    expect(page.page.innerHTML).toContain('fill="#8e4ec6"');
    await page.unmount();
  });
});
