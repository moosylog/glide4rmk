// @vitest-environment happy-dom
// The click harness itself (mount.tsx, ADR 0030): a step that returns a promise
// is waited for inside act(), so its updates never spill into the next test.
// Before, `run` left an async act() open after an Undo in Draft on the
// simulated Glove80, and a screen mounted in the next test stopped redrawing.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { KeymapCenter } from "../ui/keymap/KeymapCenter";
import type { KeyAction } from "../model/action-types";
import { mountWorkbench, type Mounted } from "./mount";

const B = { Single: { Key: { Hid: "B" } } } as KeyAction;
const keyText = (page: Mounted) => page.canvasKey(0, 1).textContent;
describe("the click harness", () => {
  it("waits for a step that returns a promise: Undo in Draft on the simulated Glove80", async () => {
    const page = await mountWorkbench(<KeymapCenter />, { board: glove80Board, mode: "draft" });
    const before = keyText(page);
    await page.run(() => page.bench.io.setKey(page.state().view.uiLayer, 0, 1, B));
    await page.run(() => page.bench.io.travel("undo"));
    expect(keyText(page)).toBe(before);
  });

  it("mounts a screen that redraws after that test", async () => {
    const page = await mountWorkbench(<KeymapCenter />, { board: glove80Board, mode: "draft" });
    const before = keyText(page);
    await page.run(() => page.bench.io.setKey(page.state().view.uiLayer, 0, 1, B));
    expect(keyText(page)).not.toBe(before);
  });
});
