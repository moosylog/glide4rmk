// @vitest-environment happy-dom
// Settings → Look → the theme editor (todo 34): make a theme, change a colour,
// undo it, see a warning, save it, wear it; edit and delete it.

import { afterEach, describe, expect, it } from "vitest";
import { mountWorkbench } from "../../../test/mount";
import { SettingsBody } from "../../SettingsPanel";
import { customThemes } from "./custom";
import { getTheme, setTheme } from "./index";

const setValue = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("the theme editor", () => {
  afterEach(() => {
    customThemes.set([]);
    setTheme("dark");
  });

  it("makes a theme, undoes a change, warns about a color, saves and wears it, then deletes it", async () => {
    const page = await mountWorkbench(<SettingsBody onCode={() => {}} />, { fixture: "plain", board: { lighting: false, pointing: false }, mode: "draft" });
    await page.click(page.button("Make your own theme"));
    expect(page.shows("Every text and key color reads well.")).toBe(true);
    const colours = () => [...page.page.querySelectorAll<HTMLInputElement>('input[type="color"]')];
    const text = () => colours()[2];
    const before = text().value;
    await page.run(() => setValue(text(), "#202020"));
    expect(page.shows(/^Text on /)).toBe(false);
    expect(page.page.textContent).toContain("reads at");
    await page.click(page.button("Undo"));
    expect(text().value).toBe(before);
    expect(page.shows("Every text and key color reads well.")).toBe(true);
    await page.click(page.button("Redo"));
    expect(text().value).toBe("#202020");

    await page.run(() => setValue(page.page.querySelector<HTMLInputElement>('input[maxlength="40"]')!, "Slate"));
    await page.click(page.button("Save theme"));
    expect(customThemes.get().map((theme) => [theme.id, theme.name])).toEqual([["custom-1", "Slate"]]);
    expect(customThemes.get()[0].main["text-main"]).toBe("#202020");
    expect(getTheme()).toBe("custom-1");
    expect(page.shows("Slate")).toBe(true);
    expect(page.shows("Edit Slate")).toBe(true);

    await page.click(page.button("Delete"));
    expect(customThemes.get()).toEqual([]);
    expect(getTheme()).toBe("dark");
  });

  it("will not save a theme without a name", async () => {
    const page = await mountWorkbench(<SettingsBody onCode={() => {}} />, { fixture: "plain", board: { lighting: false, pointing: false }, mode: "draft" });
    await page.click(page.button("Make your own theme"));
    await page.run(() => setValue(page.page.querySelector<HTMLInputElement>('input[maxlength="40"]')!, " "));
    expect(page.button("Save theme").getAttribute("aria-disabled")).toBe("true");
    await page.click(page.button("Cancel"));
    expect(customThemes.get()).toEqual([]);
  });
});
