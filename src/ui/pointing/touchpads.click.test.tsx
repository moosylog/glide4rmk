// @vitest-environment happy-dom
// The Go60's touchpads as GLIDE has them: drawn on the canvas with what they
// do, clicked to open their window, each mode picked, a layer of their own
// added and removed, and every change on the keyboard in Live, nothing else
// sent; drawn only where the keyboard has pointing.

import { describe, expect, it, vi } from "vitest";
import type { PointingMode } from "../../model/action-types";
import { normalizePointingConfig, pointingModeKind, pointingModeOn, pointingOverrideLayers } from "../../model/pointing";
import { glove80Board } from "../../session/mock/glove80";
import { memorySession } from "../../session/mock/board";
import { plain36Board } from "../../session/mock/plain36";
import { offlineBoard } from "../../session/offline/board";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeyEditor } from "../keymap/KeyEditor";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { savedWant } from "../shared/saved-file";
import { termFor } from "../shared/terms";

const pad = (page: Mounted, id: number) => page.page.querySelector(`[data-pointing-device-id="${id}"]`);
const testId = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const windowOpen = (page: Mounted) => testId(page, "touchpad-window");

/** Sets a select's or a slider's value as a person would: the browser's own setter, then its events. */
async function choose(page: Mounted, element: HTMLInputElement | HTMLSelectElement, value: string) {
  await page.run(() => {
    const proto = element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const want = (page: Mounted) => page.state().want.pointing!;
const modeOn = (page: Mounted, layer: number | null): PointingMode => pointingModeOn(want(page), 0, layer)!;
/** One setting of the left pad's default, if it is in that mode. */
const setting = (page: Mounted, kind: string, key: string) => (modeOn(page, null) as unknown as Record<string, Record<string, unknown> | undefined>)[kind]?.[key];

describe("the Go60's touchpads", () => {
  it("names the touchpads in the how-to line only where some are drawn", async () => {
    const go60 = await mountWorkbench(<KeyEditor />, { board: memorySession(offlineBoard("go60"), "mock"), mode: "live" });
    expect(go60.page.textContent).toContain(termFor("hint.clickPad", "technical", { noun: "touchpad" }));
    const plain = await mountWorkbench(<KeyEditor />, { board: memorySession(plain36Board, "mock"), mode: "live" });
    expect(plain.page.textContent).toContain(termFor("hint.click", "technical"));
  });

  it("marks a changed pad of a file until it is saved", async () => {
    const page = await mountWorkbench(<KeymapCenter />, { board: memorySession(offlineBoard("go60"), "mock"), mode: "draft" });
    const marked = () => pad(page, 0)!.querySelector("[stroke-dasharray]") !== null;
    await page.run(() => savedWant.set(page.state().want));
    await page.click(pad(page, 0)!);
    expect(marked()).toBe(false);
    await page.click(testId(page, "pad-mode-Cursor")!);
    await page.click(testId(page, "touchpad-close")!);
    await page.until(marked, "marked as not saved");
    await page.run(() => savedWant.set(page.state().want));
    expect(marked()).toBe(false);
  });

  it("open from the canvas, take each mode, a layer of their own and Undo, and the keyboard gets exactly that", async () => {
    const session = memorySession(offlineBoard("go60"), "mock");
    const sent = vi.spyOn(session.pointing, "set");
    const page = await mountWorkbench(<KeymapCenter />, { board: session, mode: "live" });

    // On the canvas: the pad's name, what it does on the open layer, and click to configure.
    expect(pad(page, 0)!.textContent).toContain("Left touchpad");
    // The new Go60 layout starts its left pad on Scroll.
    expect(pad(page, 0)!.textContent).toContain(termFor("pad.summary.Scroll", "technical"));
    expect(pad(page, 1)!.textContent).toContain(termFor("pad.configure", "technical"));

    await page.click(pad(page, 0)!);
    expect(windowOpen(page)).not.toBeNull();
    expect(windowOpen(page)!.getAttribute("aria-label")).toBe("Left touchpad");
    expect(testId(page, "pad-row-default")!.textContent).toContain(termFor("pad.defaultAll", "technical"));
    // Every mode has the same sections, as GLIDE's Move and Scroll: speed, direction, and when you tap the pad.
    for (const kind of ["Scroll", "Sniper", "Caret", "Drag", "Press", "Keypad", "Cursor"] as const) {
      await page.click(testId(page, `pad-mode-${kind}`)!);
      await page.until(() => pointingModeKind(modeOn(page, null)) === kind, `${kind} chosen`);
      expect(testId(page, "pad-explain")!.textContent).toBe(termFor(`pad.explain.${kind}`, "technical"));
      // One short line beside the picture, or the steps.
      const line = kind === "Drag" || kind === "Press" ? undefined : termFor(kind === "Sniper" ? "pad.fineAim" : `pad.summary.${kind}`, "technical");
      expect(testId(page, "pad-line")?.textContent, kind).toBe(line);
      expect(testId(page, "pad-speed-field"), kind).not.toBeNull();
      expect(testId(page, "pad-flip-x"), kind).not.toBeNull();
      expect(testId(page, "pad-tap"), kind).not.toBeNull();
      expect(!!testId(page, "pad-axis-x")).toBe(kind === "Caret" || kind === "Keypad");
      expect(!!testId(page, "pad-button-left")).toBe(kind !== "Caret" && kind !== "Keypad");
    }

    // The tap: Cursor's button is chosen (stored as CursorRemap) and back; Scroll's is the pad's own left click, explained.
    await page.click(testId(page, "pad-button-right")!);
    await page.until(() => setting(page, "CursorRemap", "primary_button") === 2, "tap = right click");
    expect(testId(page, "pad-mode-Cursor")!.getAttribute("aria-pressed")).toBe("true");
    await page.click(testId(page, "pad-button-left")!);
    await page.until(() => pointingModeKind(modeOn(page, null)) === "Cursor", "tap = left click again");
    await page.click(testId(page, "pad-mode-Scroll")!);
    expect(testId(page, "pad-button-left")!.getAttribute("aria-pressed")).toBe("true");
    // The other buttons are not offered where they cannot be chosen; the (i) says why.
    expect(testId(page, "pad-button-right")).toBeNull();
    expect(testId(page, "pad-tap-fixed")!.textContent).toBe(termFor("pad.tap.fixedShort", "technical"));
    expect(testId(page, "pad-tap")!.textContent).toContain(termFor("pad.tap.fixed", "technical"));
    await page.click(testId(page, "pad-mode-Cursor")!);

    // Speed and direction, in GLIDE's words; never a divisor unless asked.
    expect(testId(page, "pad-exact")).toBeNull();
    await choose(page, testId(page, "pad-speed") as HTMLInputElement, "1");
    await page.until(() => setting(page, "Cursor", "divisor_x") === 2, "slow");
    expect(testId(page, "pad-speed-word")!.textContent).toBe("Slow");
    expect(testId(page, "pad-flip-x")!.getAttribute("aria-label")).toBe(termFor("pad.flip.pointer.x", "technical"));
    expect(testId(page, "pad-flip-shows-x")!.getAttribute("data-to")).toBe("right");
    await page.click(testId(page, "pad-flip-x")!);
    await page.until(() => setting(page, "Cursor", "invert_x") === true, "flipped");
    expect(testId(page, "pad-flip-shows-x")!.getAttribute("data-to")).toBe("left");
    await page.run(() => page.bench.io.travel("undo"));
    expect(setting(page, "Cursor", "invert_x")).toBe(false);

    // Drag's button by name.
    await page.click(testId(page, "pad-mode-Drag")!);
    await page.click(testId(page, "pad-button-right")!);
    await page.until(() => setting(page, "Drag", "latches") === 2, "right button");
    expect(testId(page, "pad-hidden")!.textContent).toBe(termFor("pad.hiddenOne", "technical"));

    // A layer of its own: added, changed, the default untouched, then removed.
    const add = testId(page, "pad-add-layer") as HTMLSelectElement;
    expect([...add.options].filter((option) => !option.disabled).map((option) => option.value)).toEqual(["0", "1", "2", "3"]);
    await choose(page, add, "2");
    await page.until(() => pointingOverrideLayers(want(page), 0).includes(2), "layer added");
    expect(testId(page, "pad-row-2")!.getAttribute("aria-pressed")).toBe("true");
    await page.click(testId(page, "pad-mode-Scroll")!);
    await page.until(() => pointingModeKind(modeOn(page, 2)) === "Scroll", "Scroll on the layer");
    expect(pointingModeKind(modeOn(page, null))).toBe("Drag");
    expect([...(testId(page, "pad-add-layer") as HTMLSelectElement).options].map((option) => option.value)).not.toContain("2");
    await page.click(testId(page, "pad-remove-2")!);
    await page.until(() => pointingOverrideLayers(want(page), 0).length === 0, "layer removed");
    expect(testId(page, "pad-row-default")!.getAttribute("aria-pressed")).toBe("true");

    // GLIDE's Reset to default, and Swap with the other touchpad.
    await page.click(testId(page, "pad-mode-Scroll")!);
    expect(testId(page, "pad-flip-y")!.getAttribute("aria-label")).toBe(termFor("pad.flip.scroll.y", "technical"));
    await page.click(testId(page, "touchpad-swap")!);
    await page.until(() => pointingModeKind(pointingModeOn(want(page), 1, null)!) === "Scroll", "swapped");
    expect(pointingModeKind(modeOn(page, null))).toBe("Cursor");
    await page.click(testId(page, "pad-mode-Press")!);
    await page.click(testId(page, "pad-reset")!);
    await page.until(() => pointingModeKind(modeOn(page, null)) === "Cursor", "reset");

    // Live: the keyboard ends with what the window shows, and each write carried a change.
    await page.until(() => sent.mock.calls.length > 0 && JSON.stringify(sent.mock.calls.at(-1)![0].devices) === JSON.stringify(normalizePointingConfig(want(page)).devices), "sent", 5000);
    expect(normalizePointingConfig(await session.pointing.get()).devices).toEqual(normalizePointingConfig(want(page)).devices);
    const bodies = sent.mock.calls.map(([config]) => JSON.stringify([config.devices, config.overrides]));
    expect(bodies.every((body, i) => i === 0 || body !== bodies[i - 1])).toBe(true);

    await page.click(testId(page, "touchpad-close")!);
    expect(windowOpen(page)).toBeNull();
  });

  it("holds the keyboard: focus moves in, Escape puts a key picker away before the window", async () => {
    const page = await mountWorkbench(<KeymapCenter />, { board: memorySession(offlineBoard("go60"), "mock"), mode: "draft" });
    const escape = (from: Element) => page.run(() => void from.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await page.click(pad(page, 0)!);
    const dialog = page.page.querySelector<HTMLElement>('[role="dialog"]')!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(dialog);
    await page.click(testId(page, "pad-mode-Caret")!);
    await page.click(testId(page, "pad-key-keycode_up")!);
    expect(testId(page, "pad-key-keycode_up")!.getAttribute("aria-expanded")).toBe("true");
    await escape(testId(page, "pad-key-keycode_up")!);
    expect(testId(page, "pad-key-keycode_up")!.getAttribute("aria-expanded")).toBe("false");
    expect(windowOpen(page)).not.toBeNull();
    await escape(testId(page, "pad-key-keycode_up")!);
    expect(windowOpen(page)).toBeNull();
  });

  it.each([
    ["the Go60 keyboard", () => mountWorkbench(<KeymapCenter />, { board: memorySession(offlineBoard("go60"), "mock"), mode: "draft" }), 2],
    ["a Go60 file", () => mountWorkbench(<KeymapCenter />, { fixture: "go60-magic", mode: "draft" }), 2],
    ["a Go60 file without pointing", () => mountWorkbench(<KeymapCenter />, { fixture: "go60-magic", board: { pointing: false }, mode: "draft" }), 0],
    ["the Glove80, which places none", () => mountWorkbench(<KeymapCenter />, { board: glove80Board, mode: "draft" }), 0],
    ["the plain 36", () => mountWorkbench(<KeymapCenter />, { board: plain36Board, mode: "draft" }), 0],
    ["a plain Glove80 file without pointing", () => mountWorkbench(<KeymapCenter />, { fixture: "plain", board: { pointing: false }, mode: "draft" }), 0],
  ] as const)("draws %s's pads only where it has pointing and a place for them", async (_, open, count) => {
    const page = await open();
    expect(page.page.querySelectorAll("[data-pointing-device-id]").length).toBe(count);
  });
});
