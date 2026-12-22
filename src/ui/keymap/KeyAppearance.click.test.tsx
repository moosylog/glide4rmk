// @vitest-environment happy-dom
// The Appearance tab (ADR 0094): a key's colour, label and picture, set on the
// layer shown, drawn on the keyboard at once, one Undo step each.

import { describe, expect, it } from "vitest";
import { mountWorkbench } from "../../test/mount";
import { iconData } from "../keyface/keyIconData";
import { KeyEditor } from "./KeyEditor";
import { KeymapCenter } from "./KeymapCenter";

const Keymap = () => (
  <>
    <KeymapCenter />
    <KeyEditor />
  </>
);

const typeInto = (input: HTMLInputElement, text: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("a key's appearance", () => {
  it("takes a colour and a label, draws them, and undoes them", async () => {
    const page = await mountWorkbench(<Keymap />, { fixture: "tailorkey", mode: "draft" });
    await page.dispatch({ type: "show", layer: 0 });
    await page.click(page.canvasKey(2, 1));
    const offset = 2 * 14 + 1;
    await page.click(page.button("Key appearance"));
    expect(page.shows("Kept in the layout file")).toBe(true);

    await page.click(page.button("Colour #ffecb3"));
    expect(page.state().notes.decorations).toEqual({ [`0.${offset}`]: { background: "#ffecb3" } });
    expect(page.page.innerHTML).toContain('fill="#ffecb3"');

    const label = page.page.querySelector<HTMLInputElement>('input[placeholder="What the key does"]')!;
    typeInto(label, "Hello");
    label.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    await page.wait(0);
    expect(page.state().notes.decorations[`0.${offset}`]).toEqual({ background: "#ffecb3", label: "Hello" });
    expect(page.page.textContent).toContain("Hello");

    await page.bench.io.travel("undo");
    expect(page.state().notes.decorations[`0.${offset}`]).toEqual({ background: "#ffecb3" });

    // Another layer's same key has none.
    await page.dispatch({ type: "show", layer: 1 });
    expect(page.page.innerHTML).not.toContain('fill="#ffecb3"');
    await page.unmount();
  });

  it("is taken off a key with one click", async () => {
    const page = await mountWorkbench(<Keymap />, { fixture: "tailorkey", mode: "draft" });
    await page.dispatch({ type: "show", layer: 0 });
    await page.click(page.canvasKey(2, 1));
    await page.click(page.button("Key appearance"));
    await page.click(page.button("Colour #d6ecff"));
    await page.click(page.button("Remove all three"));
    expect(page.state().notes.decorations).toEqual({});
    await page.unmount();
  });

  it("offers GLIDE's pictures by a search, and draws the one picked", async () => {
    const page = await mountWorkbench(<Keymap />, { fixture: "tailorkey", mode: "draft" });
    await page.dispatch({ type: "show", layer: 0 });
    await page.click(page.canvasKey(2, 1));
    await page.click(page.button("Key appearance"));
    const search = page.page.querySelector<HTMLInputElement>('input[placeholder^="Search pictures"]')!;
    typeInto(search, "angle-double-up");
    await page.wait(0);
    await page.click(page.button("Picture fa-angle-double-up"));
    expect(page.state().notes.decorations["0.29"]).toEqual({ icon: "fa-angle-double-up" });
    // The key itself draws it, not only the picker.
    expect(page.page.innerHTML.split(iconData("fa-angle-double-up")!.body.slice(0, 40)).length).toBeGreaterThan(2);
    await page.unmount();
  });
});
