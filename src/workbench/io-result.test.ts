import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import type { KeyAction } from "../model/action-types";
import { destinationOf } from "./io-result";

const key = (code: string) => ({ Single: { Key: { Hid: code } } }) as KeyAction;

describe("what the io answers", () => {
  it("says where an accepted change went: the draft, the keyboard or the file", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io }) => {
      expect(await io.setKey(0, 0, 1, key("B"))).toMatchObject({ ok: true, went: "draft" });
      expect(await io.apply("swap_keys", { a: { layer: 0, row: 0, col: 1 }, b: { layer: 0, row: 0, col: 2 } })).toMatchObject({ ok: true, went: "draft" });
    });
    await withTestWorkbench(glove80Board, { mode: "live" }, async ({ io }) => {
      expect(await io.setKey(0, 0, 1, key("B"))).toMatchObject({ ok: true, went: "keyboard" });
    });
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ io }) => {
      expect(await io.setKey(0, 0, 1, key("B"))).toMatchObject({ ok: true, went: "file" });
    });
    expect([destinationOf(true, true), destinationOf(false, true), destinationOf(false, false)]).toEqual(["file", "draft", "keyboard"]);
  });

  it("says why a change was refused", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io }) => {
      expect(await io.travel("undo")).toMatchObject({ ok: false, reason: "nothing" });
      // A key that turns on a layer the keyboard does not have: Guard stops it.
      expect(await io.setKey(0, 0, 1, { Single: { LayerOn: 99 } } as KeyAction)).toMatchObject({ ok: false, reason: "stopped", guarded: true });
    });
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ io }) => {
      expect(io.setLive(true)).toMatchObject({ ok: false, reason: "unsupported" });
      expect(await io.switchBleProfile(0)).toMatchObject({ ok: false, reason: "unsupported" });
    });
  });
});
