// @vitest-environment happy-dom
// The board is one Tab stop; the arrows move from key to key.

import { describe, expect, it } from "vitest";
import { mountWorkbench } from "../test/mount";
import { KeymapCenter } from "./keymap/KeymapCenter";

const keys = (page: HTMLElement) => [...page.querySelectorAll<SVGGElement>("g[data-key][role=button]")];

describe("the board by keyboard", () => {
  it("has one Tab stop, moves with the arrows and names keys as the screen does", async () => {
    const page = await mountWorkbench(<KeymapCenter />, { fixture: "plain", mode: "draft" });
    const stops = () => keys(page.page).filter((key) => key.getAttribute("tabindex") === "0");
    expect(stops()).toHaveLength(1);
    const first = stops()[0];
    expect(first.getAttribute("aria-label")).toMatch(/Left hand · row \d, column \d/);
    await page.run(() => first.focus());
    await page.key("ArrowRight", {}, first);
    expect(document.activeElement).not.toBe(first);
    expect(stops()).toEqual([document.activeElement]);
  });
});
