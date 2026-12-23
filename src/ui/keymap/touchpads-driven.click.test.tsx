// @vitest-environment happy-dom
// Touchpad modules a firmware drives (ADR 0081, 0083), on a test profile: the
// Glove80 with a device id on each place. Offered in Add-ons, drawn once the
// layout fits them, gone again with Undo, and clicked they open the touchpad window.

import { describe, expect, it, vi } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { AddOnsSection } from "../properties/AddOnsSection";
import { KeymapCenter } from "./KeymapCenter";

vi.mock("../../model/boards/add-ons", async (original) => {
  const real = await original<typeof import("../../model/boards/add-ons")>();
  return { ...real, GLOVE80_ADD_ONS: real.GLOVE80_ADD_ONS.map((place, i) => ({ ...place, deviceId: i })) };
});

const pads = (page: Mounted) => [...page.page.querySelectorAll("[data-add-on]")].map((pad) => pad.getAttribute("data-add-on"));
const testId = (page: Mounted, id: string) => page.page.querySelector<HTMLElement>(`[data-testid="${id}"]`);

describe("touchpad modules the firmware drives", () => {
  it("are offered, drawn where GLIDE draws them, and open the full touchpad window", async () => {
    const page = await mountWorkbench(
      <>
        <AddOnsSection label="" />
        <KeymapCenter />
      </>,
      { board: glove80Board, mode: "draft" },
    );
    expect(pads(page)).toEqual([]);
    await page.click(page.button("Right touchpad"));
    expect(page.state().notes.modules).toEqual(["rh-cirque"]);
    expect(pads(page)).toEqual(["right-touchpad"]);
    const pad = page.page.querySelector('[data-add-on="right-touchpad"]')!;
    expect(pad.getAttribute("role")).toBe("button");
    expect(pad.querySelector("circle")!.getAttribute("cx")).toBe("10.7");
    await page.click(pad);
    expect(testId(page, "touchpad-window")).not.toBeNull();
    await page.click(page.button("Set up"));
    await page.until(() => testId(page, "pad-mode-Scroll") !== null, "the modes");
    await page.click(testId(page, "pad-mode-Scroll")!);
    expect(page.state().want.pointing!.devices.map(({ device_id }) => device_id)).toContain(1);
    await page.click(testId(page, "touchpad-close")!);

    await page.run(() => page.bench.io.setNotes({ modules: ["cirque"] }));
    expect(pads(page)).toEqual(["left-touchpad", "right-touchpad"]);
    await page.run(() => page.bench.io.setNotes({ modules: [] }));
    expect(pads(page)).toEqual([]);
  });
});
