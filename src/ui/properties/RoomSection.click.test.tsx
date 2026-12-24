// @vitest-environment happy-dom
// Properties → Room: what fits, counted from what you want, on a Glove80 and on
// a board with no profile, no lights and one half.

import { describe, expect, it } from "vitest";
import { plain36Board } from "../../session/mock/plain36";
import { mountWorkbench } from "../../test/mount";
import { RoomSection } from "./RoomSection";

const rows = (page: HTMLElement) => [...page.querySelectorAll("[data-room-row]")].map((row) => row.getAttribute("data-room-row"));

describe("Properties → Room", () => {
  it("lists only what a plain board has", async () => {
    const page = await mountWorkbench(<RoomSection />, { board: plain36Board, mode: "draft" });
    expect(rows(page.page)).toEqual(expect.arrayContaining(["layers", "combos", "macroText", "macros", "morse", "forks"]));
    expect(rows(page.page)).not.toContain("keyLights");
    expect(rows(page.page)).not.toContain("holdKeys");
    expect(page.page.textContent).toContain("Changing what a key does uses none of these tables.");
  });

  it("counts a change not yet sent", async () => {
    const page = await mountWorkbench(<RoomSection />, { fixture: "plain", mode: "draft" });
    const combos = () => page.page.querySelector('[data-room-row="combos"]')?.textContent;
    expect(combos()).toContain("0 of 32");
    await page.bench.io.apply("set_combos", { combos: [{ slot: 0, combo: { Actions: { actions: [{ Single: { Key: { Hid: "A" } } }, { Single: { Key: { Hid: "B" } } }], output: { Single: { Key: { Hid: "C" } } }, layers: 0xffffffff } } }] });
    await page.until(() => Boolean(combos()?.includes("1 of 32")), "counted");
  });
});
