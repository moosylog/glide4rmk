// @vitest-environment happy-dom
// Key details from a key's menu, on TailorKey: it opens in the voice the app
// speaks, shows the key as the layout file writes it (RMK), in sentences
// (Friendly) and as JSON, and Copy gives the view on show.

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { setWording } from "../shared/terms";
import { KeymapCenter } from "./KeymapCenter";

async function detailsOf(row: number, col: number): Promise<Mounted> {
  const page = await mountWorkbench(<KeymapCenter />, { fixture: "tailorkey", mode: "draft" });
  await page.dispatch({ type: "show", layer: 0 });
  const key = page.canvasKey(row, col);
  act(() => {
    key.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 2 }));
  });
  await page.click(page.button("Show details"));
  return page;
}

const dialog = (page: Mounted) => page.page.querySelector('[data-testid="key-details"]');

afterEach(() => {
  setWording("technical");
  vi.restoreAllMocks();
});

describe("Key details", () => {
  it("opens from the key's menu on the RMK view, with the key as the layout file writes it", async () => {
    const page = await detailsOf(3, 1);
    expect(dialog(page)).not.toBeNull();
    await page.until(() => /MT\(KC_A,LGui,HRM_pinky_v1_TK\)/.test(dialog(page)?.textContent ?? ""), "the key's token");
    expect(dialog(page)?.textContent).toContain("[behavior.morse.profiles.HRM_pinky_v1_TK]");
    await page.unmount();
  });

  it("opens on Friendly in the friendly voice, and shows JSON on asking", async () => {
    setWording("friendly");
    const page = await detailsOf(3, 1);
    const friendly = page.page.querySelector('[data-testid="key-details-friendly"]');
    expect(friendly?.textContent).toContain("Base · LH C5R4");
    expect(friendly?.textContent).toContain("Behavior HRM_pinky_v1_TK");
    expect(friendly?.textContent).toMatch(/When held: .*When tapped: A/);
    expect(friendly?.textContent).toContain("GLIDE4RMK ");
    await page.click(page.button("JSON"));
    expect(page.page.querySelector('[data-testid="key-details-json"]')?.textContent).toContain('"TapHold"');
    await page.unmount();
  });

  it("heads the window with the key's place, and shows the Markdown on asking", async () => {
    setWording("friendly");
    const page = await detailsOf(3, 1);
    expect(dialog(page)?.querySelector("h2")?.textContent).toBe("Left hand · row 4, column 5");
    expect(dialog(page)?.textContent).toContain("Key LH C5R4");
    await page.click(page.button("Show Markdown"));
    expect(page.page.querySelector<HTMLTextAreaElement>('[data-testid="key-details-source"]')?.value).toContain("**Base · LH C5R4**");
    await page.click(page.button("Show formatted"));
    expect(page.page.querySelector('[data-testid="key-details-friendly"]')).not.toBeNull();
    await page.unmount();
  });

  it("says Copied for a moment after copying", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const page = await detailsOf(3, 1);
    await page.click(page.button(/^Copy $/));
    await page.until(() => /Copied/.test(dialog(page)?.textContent ?? ""), "Copied");
    await page.unmount();
  });

  it("copies the view on show, and closes with Escape", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const page = await detailsOf(3, 1);
    await page.click(page.button("JSON"));
    await page.click(page.button(/^Copy $/));
    expect(write).toHaveBeenCalledWith(expect.stringContaining('"name": "Base"'));
    await page.key("Escape");
    expect(dialog(page)).toBeNull();
    await page.unmount();
  });
});
