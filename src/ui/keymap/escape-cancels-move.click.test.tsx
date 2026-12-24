// @vitest-environment happy-dom
// Escape lets go of a key picked up with Space wherever the focus is, as the
// canvas pill says, and does no more: a light tab stays open. A text field, a
// menu and a window keep Escape for themselves.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { BoardEditor } from "../lighting/BoardEditor";
import { getMessages } from "../messages/store";
import { SettingsPanel } from "../SettingsPanel";
import { KeymapCenter } from "./KeymapCenter";

const CANCELED = "Nothing moved: the move was canceled";
const canceled = () => getMessages().toasts.some(({ text }) => text === CANCELED);
const openTab = (page: Mounted) => page.page.querySelector('[role="tab"][aria-selected="true"]')!.textContent;

/** A key chosen and picked up on Colors, then a click on the tab, which takes the focus. */
async function pickedUp() {
  const page = await mountWorkbench(
    <>
      <SettingsPanel onKeymap={() => {}} />
      <KeymapCenter />
      <BoardEditor size={310} />
    </>,
    { board: glove80Board, mode: "draft" },
  );
  await page.dispatch({ type: "show", layer: 0 });
  const colors = page.button(/Per key/);
  await page.click(colors);
  await page.click(page.canvasKey(3, 1));
  await page.key(" ", {}, page.canvasKey(3, 1));
  await page.click(colors);
  await page.run(() => colors.focus());
  expect(page.shows("Picked up")).toBe(true);
  return page;
}

describe("Escape with a key picked up", () => {
  it("cancels the move from a tab, and only that: the light tab and the chosen key stay", async () => {
    const page = await pickedUp();
    await page.key("Escape");
    expect(page.shows("Picked up")).toBe(false);
    expect(canceled()).toBe(true);
    expect(openTab(page)).toBe("Per key");
    expect(page.state().view.selection).toMatchObject({ type: "key", row: 3, col: 1 });
    // The next Escape is the way back to the whole keyboard, as ever.
    await page.key("Escape");
    expect(openTab(page)).toBe("Effects");
  });

  it("cancels it with the focus on nothing, on another key or on a slider", async () => {
    for (const from of [() => document.body, (page: Mounted) => page.canvasKey(0, 1), () => document.querySelector('input[type="range"]')!]) {
      const page = await pickedUp();
      await page.key("Escape", {}, from(page));
      expect(page.shows("Picked up")).toBe(false);
      expect(openTab(page)).toBe("Per key");
      await page.unmount();
    }
  });

  it("leaves a text field its Escape", async () => {
    const page = await pickedUp();
    const field = document.body.appendChild(document.createElement("input"));
    await page.key("Escape", {}, field);
    field.remove();
    expect(page.shows("Picked up")).toBe(true);
  });

  it("closes an open menu first", async () => {
    const page = await pickedUp();
    await page.run(() => page.canvasKey(0, 1).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: 20 })));
    await page.key("Escape");
    expect(document.querySelector("[role=menu]")).toBeNull();
    expect(page.shows("Picked up")).toBe(true);
    await page.key("Escape");
    expect(page.shows("Picked up")).toBe(false);
  });

  it("closes the Settings window first, and leaves the light tab too", async () => {
    const page = await pickedUp();
    const settings = () => document.querySelector('aside[aria-label="Settings"]');
    await page.click(document.querySelector('button[aria-label="Settings"]')!);
    expect(settings()).not.toBeNull();
    await page.key("Escape");
    expect(settings()).toBeNull();
    expect(page.shows("Picked up")).toBe(true);
    expect(openTab(page)).toBe("Per key");
  });
});
