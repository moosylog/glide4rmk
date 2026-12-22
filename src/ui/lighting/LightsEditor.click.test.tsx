// @vitest-environment happy-dom
// The panel under the board under Lights, clicked: a key gets a light, Paint
// gives it to others, and it works on an opened file with no keyboard.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { BoardEditor } from "./BoardEditor";

const screen = (
  <>
    <KeymapCenter />
    <BoardEditor size={310} />
  </>
);
const cells = (page: Mounted) => page.state().want.scenes.filter((cell) => cell.layer === 0);
const colour = { Solid: { color: { r: 239, g: 68, b: 68 } } };

async function lit(options: Parameters<typeof mountWorkbench>[1]) {
  const page = await mountWorkbench(screen, options);
  await page.dispatch({ type: "show", layer: 0 });
  await page.click(page.button(/^Lights $/));
  return page;
}

describe("the Lights panel's Key tab", () => {
  it("replaces the key editor under Lights and gives the clicked key a colour, on an opened file", async () => {
    const page = await lit({ fixture: "plain", mode: "live" });
    expect(page.shows("Pick Key")).toBe(false);
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    expect(cells(page).map((cell) => cell.effect)).toEqual([colour]);
    expect(page.shows("Why it looks like this: Layer colours") || page.shows("Why it looks like this: Layer scenes")).toBe(true);
    await page.click(page.button(/^Blink $/));
    expect(cells(page)[0].effect).toHaveProperty("Blink");
    await page.click(page.button(/^(No colour|Layer below) $/));
    expect(cells(page)).toEqual([]);
    await page.click(page.button(/^Keys $/));
    expect(page.shows("Pick Key")).toBe(true);
  });

  it("paints other keys with the key's light", async () => {
    const page = await lit({ board: { ...glove80Board, seedScenes: [] }, mode: "draft" });
    await page.click(page.canvasKey(0, 0));
    await page.click(page.button("#EF4444"));
    await page.click(page.button(/Paint/));
    await page.click(page.canvasKey(0, 1));
    await page.click(page.canvasKey(0, 2));
    expect(cells(page)).toHaveLength(3);
  });
});
