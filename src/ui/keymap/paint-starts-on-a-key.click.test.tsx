// @vitest-environment happy-dom
// Only a press on a key starts painting. A drag that began elsewhere with the
// button down (a touchpad, the panel under the board) paints none of the keys
// it crosses, with Paint on under Colors or Appearance.

import { beforeEach, describe, expect, it } from "vitest";
import { offlineBoard } from "../../session/offline/board";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { BoardEditor } from "../lighting/BoardEditor";
import { lightView } from "../lighting/lightView";
import { appearanceStore } from "./appearanceStore";
import { KeymapCenter } from "./KeymapCenter";

const TABS = {
  Colors: { tab: /Per key/, paint: () => lightView.setBrush({ kind: "off" }) },
  Appearance: { tab: "Decorations", paint: () => appearanceStore.togglePaint({ background: "#f76b15" }) },
};

// A board keeps its appearance in the browser.
beforeEach(() => localStorage.clear());

const given = (page: Mounted) => [page.state().want.scenes, page.state().notes.decorations];

async function painting({ tab, paint }: (typeof TABS)[keyof typeof TABS]) {
  const page = await mountWorkbench(
    <>
      <KeymapCenter />
      <BoardEditor size={310} />
    </>,
    { board: offlineBoard("go60"), mode: "draft" },
  );
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(tab));
  await page.run(paint);
  return page;
}

describe.each(["Colors", "Appearance"] as const)("Paint under %s", (name) => {
  it.each([
    ["a touchpad", () => document.querySelector("[data-add-on], [data-pointing-device-id]")!],
    ["the panel", () => document.querySelector('[role="tablist"]')!],
  ])("does not start from %s, and still starts from a key", async (_, from) => {
    const page = await painting(TABS[name]);
    const [before, steps] = [given(page), page.state().history.past.length];
    await page.drag(from(), page.canvasKey(2, 3), { crossing: [page.canvasKey(2, 1), page.canvasKey(2, 2)] });
    await page.wait(5);
    expect(given(page)).toEqual(before);
    expect(page.state().history.past.length).toBe(steps);

    await page.drag(page.canvasKey(2, 1), page.canvasKey(2, 3), { crossing: [page.canvasKey(2, 2)] });
    await page.wait(5);
    expect(given(page)).not.toEqual(before);
    expect(page.state().history.past.length).toBe(steps + 1);
  });
});
