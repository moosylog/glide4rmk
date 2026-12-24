// @vitest-environment happy-dom
// The Appearance tab tells what a key does and offers no way to change it.

import { afterEach, describe, expect, it } from "vitest";
import { mountWorkbench } from "../../test/mount";
import { setWording, type Wording } from "../shared/terms";
import { KeyEditor } from "./KeyEditor";
import { KeymapCenter } from "./KeymapCenter";

const Keymap = () => (
  <>
    <KeymapCenter />
    <KeyEditor />
  </>
);

afterEach(() => setWording("friendly"));

describe("what a key does, on the Appearance tab", () => {
  it.each<[Wording, string, string]>([
    ["friendly", "Appearance", "When tapped: "],
    ["technical", "Decorations", "Tap action: "],
  ])("is one read-only line (%s); the other tabs keep the slot rows", async (wording, tab, start) => {
    setWording(wording);
    const page = await mountWorkbench(<Keymap />, { fixture: "tailorkey", mode: "draft" });
    await page.click(page.canvasKey(2, 1));
    const line = () => page.page.querySelector('[data-testid="key-summary"]');
    const slotButtons = () => page.page.querySelector('[aria-label="Clear On Tap"]');
    expect(line()).toBeNull();
    expect(slotButtons()).not.toBeNull();

    await page.click(page.button(tab));
    expect(line()?.textContent?.startsWith(start)).toBe(true);
    expect(line()?.querySelector("button")).toBeNull();
    expect(slotButtons()).toBeNull();
    expect(page.page.textContent).not.toContain("On Hold");

    await page.click(page.button("Layer"));
    expect(line()).toBeNull();
    expect(slotButtons()).not.toBeNull();
    await page.unmount();
  });
});
