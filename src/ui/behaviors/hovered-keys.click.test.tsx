// @vitest-environment happy-dom
// Pointing at a behavior's row outlines the keys that use it, on the layer shown.

import { expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench } from "../../test/mount";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { hoveredBehavior } from "./hoveredBehavior";

it("outlines the keys of the hovered behavior on the layer shown, until the row is left", async () => {
  const page = await mountWorkbench(<KeymapCenter />, { board: glove80Board, mode: "draft" });
  await page.dispatch({ type: "show", layer: 0 });
  const outlined = () => page.page.querySelectorAll(".animate-usage-pulse").length;
  const place = (layer: number, col: number) => ({ label: "", target: { kind: "cell" as const, layer, row: 1, col } });
  await page.run(() => hoveredBehavior.enter({ id: "macros:0", places: [place(0, 1), place(0, 2), place(1, 3)] }));
  const onFirst = outlined();
  expect(onFirst).toBeGreaterThan(0);
  await page.dispatch({ type: "show", layer: 1 });
  expect(outlined()).toBe(onFirst / 2);
  await page.run(() => hoveredBehavior.leave("macros:0"));
  expect(outlined()).toBe(0);
});
