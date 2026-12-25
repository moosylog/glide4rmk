// @vitest-environment happy-dom
// A touchpad has no lights: with a light tab open it stands back and a click
// does nothing; on the keys it opens its window, as ever.

import { describe, expect, it } from "vitest";
import { offlineBoard } from "../../session/offline/board";
import { mountWorkbench } from "../../test/mount";
import { BoardEditor } from "../BoardEditor";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { lightView } from "./lightView";

describe("the touchpads under lights", () => {
  it.each(["all", "key", "status"] as const)("have no part in the %s tab", async (tab) => {
    const page = await mountWorkbench(
      <>
        <KeymapCenter />
        <BoardEditor size={310} />
      </>,
      { board: offlineBoard("go60"), mode: "draft" },
    );
    const pad = () => page.page.querySelector("[data-pointing-device-id]")!;
    const open = () => page.page.querySelector('[data-testid="touchpad-window"]') !== null;
    await page.run(() => lightView.choose(tab));
    expect(pad().getAttribute("role")).toBe("img");
    expect(pad().getAttribute("tabindex")).toBeNull();
    expect(pad().getAttribute("aria-label")).toBe("Left touchpad: no lights");
    expect(pad().querySelector("title")!.textContent).toBe("Left touchpad: no lights");
    expect(pad().querySelector("[data-pad-legend] .pad-mouse")).not.toBeNull();
    await page.click(pad());
    expect(open()).toBe(false);
    expect(lightView.get().tab).toBe(tab);

    await page.run(() => lightView.choose("pick"));
    expect(pad().getAttribute("role")).toBe("button");
    await page.click(pad());
    expect(open()).toBe(true);
  });
});
