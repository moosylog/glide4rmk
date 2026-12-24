// What Guard stops or asks about beyond layers and references, through the io,
// on every kind of board.

import { describe, expect, it } from "vitest";
import { withTestWorkbench, type TestBoard } from "../test/harness";
import { plain36Board } from "../session/mock/plain36";
import { glove80Board } from "../session/mock/glove80";
import type { MacroOp } from "../model/wire";

const BOARDS: Array<[string, TestBoard]> = [
  ["a Glove80", { fixture: "plain" }],
  ["the Glove80 as sold", glove80Board],
  ["the plain 36", plain36Board],
];

const run = (macro: number) => [{ Tap: { TriggerMacro: macro } }] as MacroOp[];
const typeA = [{ Tap: { Key: { Hid: "A" } } }] as MacroOp[];

describe("Guard stops a macro that would never end", () => {
  it.each(BOARDS)("on %s", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      expect(await io.apply("add_behavior", { kind: "macros", value: typeA })).toMatchObject({ ok: true });
      const first = state().want.macroOps!.findIndex((ops) => ops.length > 0 && JSON.stringify(ops) === JSON.stringify(typeA));
      expect(await io.apply("update_behavior", { kind: "macros", slot: first, value: run(first) })).toMatchObject({
        ok: false,
        guarded: true,
        message: "Nothing was changed: a macro would run itself and never stop",
      });
      expect(state().want.macroOps![first]).toEqual(typeA);
      // Two that run each other: the second half of the pair is what closes the loop.
      expect(await io.apply("add_behavior", { kind: "macros", value: run(first) })).toMatchObject({ ok: true });
      const second = state().want.macroOps!.findIndex((ops, i) => i !== first && JSON.stringify(ops) === JSON.stringify(run(first)));
      expect(await io.apply("update_behavior", { kind: "macros", slot: first, value: run(second) })).toMatchObject({ ok: false, guarded: true });
    });
  });
});
