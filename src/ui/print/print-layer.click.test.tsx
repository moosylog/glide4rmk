// @vitest-environment happy-dom
// Print and picture of a layer (ADR 0096): the sheet draws each key as the
// keymap does, with what GLIDE gave it, and Save's menu asks for it.

import { describe, expect, it, vi } from "vitest";
import { mountWorkbench } from "../../test/mount";
import { FileMenus, FileReport } from "../FileMenus";
import { iconData } from "../shared/keyface/keyIconData";
import { LayerSheet } from "./LayerSheet";

describe("the sheet of a layer", () => {
  it("draws the colour, label and picture given to keys, and the layer's name", async () => {
    const page = await mountWorkbench(<LayerSheet layer={0} />, { fixture: "tailorkey", mode: "draft" });
    expect(page.page.innerHTML).not.toContain('fill="#ffecb3"');
    await page.bench.io.setNotes({ decorations: {
      "0.29": { background: "#ffecb3", label: "Hello" },
      "0.30": { icon: "fa-angle-double-up" },
    } });
    await page.wait(0);
    const html = page.page.innerHTML;
    expect(html).toContain('fill="#ffecb3"');
    expect(page.page.textContent).toContain("Hello");
    expect(html).toContain(iconData("fa-angle-double-up")!.body.slice(0, 40));
    expect(page.page.querySelector("h1")!.textContent).toMatch(/\S/);
    await page.unmount();
  });
});

describe("Save's menu", () => {
  it("prints the layer shown: the sheet is drawn for the page and goes when printing is over", async () => {
    const print = vi.fn();
    window.print = print;
    const page = await mountWorkbench(<><FileMenus /><FileReport /></>, { fixture: "tailorkey", mode: "draft" });
    await page.click(page.button("More ways to save"));
    await page.click(page.button("Print…"));
    expect(print).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".print-host .layer-sheet")).not.toBeNull();
    window.dispatchEvent(new Event("afterprint"));
    await page.wait(0);
    expect(document.querySelector(".print-host")).toBeNull();
    await page.unmount();
  });
});
