// @vitest-environment happy-dom
// The Glove80's touchpad modules on the keymap (ADR 0028): its firmware drives
// none, so a layout that fits them draws none and keeps them (ADR 0083). Driven
// ones: touchpads-driven.click.test.tsx.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { plain36Board } from "../../session/mock/plain36";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { KeymapCenter } from "./KeymapCenter";

const pads = (page: Mounted) => [...page.page.querySelectorAll("[data-add-on]")].map((pad) => pad.getAttribute("data-add-on"));

describe("touchpad modules on the keymap", () => {
  it.each([
    ["the simulated Glove80", () => mountWorkbench(<KeymapCenter />, { board: glove80Board, mode: "draft" })],
    ["a Glove80 file", () => mountWorkbench(<KeymapCenter />, { fixture: "plain", mode: "draft" })],
    ["a board without add-on places", () => mountWorkbench(<KeymapCenter />, { board: plain36Board, mode: "draft" })],
  ] as const)("are not drawn on %s, and the layout keeps them", async (_, open) => {
    const page = await open();
    await page.run(() => page.bench.io.setNotes({ modules: ["lh-cirque", "rh-cirque"] }));
    expect(pads(page)).toEqual([]);
    expect(page.state().notes.modules).toEqual(["lh-cirque", "rh-cirque"]);
  });
});
