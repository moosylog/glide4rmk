// @vitest-environment happy-dom
// A Go60 layout file with every pointing mode, on a pad or a layer, opens,
// is edited in the touchpad window (changes made and taken back, settings the
// window does not show left alone) and saves exactly as it was opened.

import { describe, expect, it } from "vitest";
import type { PointingConfig, PointingMode } from "../../model/action-types";
import { defaultPointingMode, setPointingModeOn } from "../../model/pointing";
import { withPointingSpeedNumber } from "../../model/pointing-speed";
import { withPointingKey } from "../../model/pointing-settings";
import { openOfflineDocument } from "../../session/offline/document";
import { fixtureText, openTestWorkbench } from "../../test/harness";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { renderSave } from "../../workbench/save-file";
import { KeymapCenter } from "../keymap/KeymapCenter";

const testId = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-testid="${id}"]`);

/** Every mode: the two pads' defaults and six layers of their own, with settings the window cannot name. */
function everyMode(config: PointingConfig): PointingConfig {
  const odd = (mode: PointingMode, key: string, value: number): PointingMode => {
    const [kind, body] = Object.entries(mode)[0];
    return { [kind]: { ...body, [key]: value } } as unknown as PointingMode;
  };
  const steps: Array<[number, number | null, PointingMode]> = [
    [0, null, defaultPointingMode("Scroll")],
    [1, null, defaultPointingMode("Sniper")],
    [0, 0, withPointingKey(defaultPointingMode("Caret"), "keycode_up", "W")],
    [0, 1, odd(defaultPointingMode("Drag"), "latches", 3)],
    [0, 2, defaultPointingMode("Press")],
    [0, 3, withPointingKey(defaultPointingMode("Keypad"), "keycode_tap", "Enter")],
    [1, 1, odd(defaultPointingMode("CursorRemap"), "primary_button", 0)],
    [1, 2, withPointingSpeedNumber(defaultPointingMode("Cursor"), "divisor_y", 3)],
  ];
  return steps.reduce((next, [device, layer, mode]) => setPointingModeOn(next, device, layer, mode), config);
}

describe("a Go60 file with every touchpad mode", () => {
  it("opens, is edited in the window and saves the same", async () => {
    // The file, as Save writes it.
    const maker = await openTestWorkbench({ fixture: "go60-magic" }, { mode: "draft" });
    await maker.io.setPointing(everyMode(maker.state().want.pointing!));
    const file = (await renderSave(maker.bundle, maker.state(), "toml", { name: "go60", previous: fixtureText("go60-magic") })).text;
    await maker.close();
    for (const mode of ["scroll", "sniper", "caret", "drag", "press", "keypad", "cursor"]) expect(file).toContain(`mode = "${mode}"`);

    const page = await mountWorkbench(<KeymapCenter />, { board: openOfflineDocument(file).session, mode: "draft" });
    const save = async () => (await renderSave(page.bench.bundle, page.state(), "toml", { name: "go60", previous: file })).text;
    expect(await save()).toBe(file);

    // The left pad: its layers in the rail, Drag's latch it cannot name kept, a flip made and taken back.
    await page.click(page.page.querySelector('[data-pointing-device-id="0"]')!);
    expect(["pad-row-0", "pad-row-1", "pad-row-2", "pad-row-3"].every((id) => testId(page, id))).toBe(true);
    expect(testId(page, "pad-add-layer")).toBeNull();
    await page.click(testId(page, "pad-row-1")!);
    expect(testId(page, "pad-button-left")!.getAttribute("aria-pressed")).toBe("false");
    expect(testId(page, "pad-hidden")).not.toBeNull();
    await page.click(testId(page, "pad-flip-x")!);
    expect(await save()).not.toBe(file);
    await page.click(testId(page, "pad-flip-x")!);
    expect(await save()).toBe(file);
    await page.click(testId(page, "touchpad-close")!);

    // The right pad: CursorRemap on a layer is Cursor with its tap sending nothing; uneven speeds show their numbers.
    await page.click(page.page.querySelector('[data-pointing-device-id="1"]')!);
    await page.click(testId(page, "pad-row-1")!);
    expect(testId(page, "pad-mode-Cursor")!.getAttribute("aria-pressed")).toBe("true");
    expect(testId(page, "pad-button-none")!.getAttribute("aria-pressed")).toBe("true");
    await page.click(testId(page, "pad-row-2")!);
    expect(testId(page, "pad-exact")).not.toBeNull();
    expect(await save()).toBe(file);
  });
});
