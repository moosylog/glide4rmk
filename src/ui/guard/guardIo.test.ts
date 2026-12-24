// Guard's voice on the screen: the io judges every write with `guardJudge`
// (questions in Guard's window, toasts for a stop), and Send asks before
// overwriting what the keyboard changed (`confirmOverwriteOn`).

import { afterEach, describe, expect, it, vi } from "vitest";
import type { KeyAction } from "../../model/action-types";
import { testWorkbench } from "../../test/workbench";
import { withTestWorkbench } from "../../test/harness";
import type { TestWorkbench } from "../../test/harness";
import { getMessages, resetMessages } from "../shared/messages/store";
import { confirmOverwriteOn, guardJudge } from "./guardIo";

const key = (code: string): KeyAction => ({ Single: { Key: { Hid: code } } }) as KeyAction;
const mo = (layer: number): KeyAction => ({ Single: { LayerOn: layer } }) as KeyAction;

/** Answers the next question once it is asked; a send reads the keyboard first, so wait for it. */
const answer = async (yes: boolean) => {
  await vi.waitFor(() => expect(getMessages().confirm).not.toBeNull());
  getMessages().confirm?.resolve(yes);
};

/** The plain Glove80 with the screen's Guard, in Draft or Live. */
const onScreen = (mode: "draft" | "live", check: (bench: TestWorkbench) => Promise<void>) =>
  withTestWorkbench({ fixture: "plain" }, { mode, io: (bundle) => ({ judge: guardJudge(bundle), confirmOverwrite: confirmOverwriteOn(bundle) }) }, check);

/** The keys on layer 0 that turn layer 1 on, cleared. */
function cutLayer1(layers: KeyAction[][], cols: number) {
  return (layers[0] ?? []).flatMap((action, index) =>
    JSON.stringify(action).includes('"LayerOn":1}') ? [{ layer: 0, row: Math.floor(index / cols), col: index % cols, action: "No" as KeyAction }] : [],
  );
}

describe("Guard on the screen", () => {
  afterEach(resetMessages);

  it("asks before a key cuts a layer off, and changes nothing on Reject, then writes on yes", async () => {
    await onScreen("draft", async ({ io, state, bundle }) => {
      const [only] = cutLayer1(state().want.layers, bundle.caps.num_cols);
      const cols = bundle.caps.num_cols;
      // Leave one way to layer 1, so a single key cuts it off.
      const rest = cutLayer1(state().want.layers, cols).slice(1);
      if (rest.length > 0) {
        const clearing = io.writeKeys(rest);
        await answer(true);
        expect(await clearing).toMatchObject({ ok: true });
      }
      const before = state().want.layers[0][only.row * cols + only.col];
      const refused = io.setKey(0, only.row, only.col, key("C"));
      await answer(false);
      expect(await refused).toMatchObject({ ok: false, guarded: true, reason: "rejected" });
      expect(state().want.layers[0][only.row * cols + only.col]).toEqual(before);
      const allowed = io.setKey(0, only.row, only.col, key("C"));
      await answer(true);
      expect(await allowed).toMatchObject({ ok: true });
      expect(state().want.layers[0][only.row * cols + only.col]).toEqual(key("C"));
    });
  });

  it("stops a key that points at a layer that does not exist, with a toast", async () => {
    await onScreen("draft", async ({ io, bundle }) => {
      expect(await io.setKey(0, 0, 0, mo(bundle.caps.num_layers + 3))).toMatchObject({ ok: false, guarded: true, reason: "stopped" });
      expect(getMessages().toasts.at(-1)).toMatchObject({ guard: true });
    });
  });

  it("asks before Send overwrites what the keyboard changed, and keeps it on no", async () => {
    await withTestWorkbench(
      (await import("../../session/mock/glove80")).glove80Board,
      { mode: "draft", io: (bundle) => ({ judge: guardJudge(bundle), confirmOverwrite: confirmOverwriteOn(bundle) }) },
      async ({ io, session }) => {
        expect(await io.setKey(0, 0, 0, key("F13"))).toMatchObject({ ok: true });
        await session.keymap.setKey(0, 0, 0, key("F14"));
        const sending = io.applyBatch();
        await answer(false);
        expect(await sending).toMatchObject({ ok: false });
        expect((await session.keymap.readAll())[0].actions[0]).toEqual(key("F14"));
      },
    );
  });

  it("judges an operation's result as one change: a swap asks nothing, a cut-off asks", async () => {
    const workbench = testWorkbench({ bundle: { caps: { num_cols: 2, num_layers: 2 } }, state: {} });
    const judge = guardJudge(workbench.bundle);
    const image = (layers: KeyAction[][]) => ({ ...workbench.state.want, layers, metadata: [] });
    const before = image([[key("A"), mo(1)], [key("B"), "No"]]);
    expect(await judge(before, image([[mo(1), key("A")], [key("B"), "No"]]))).toMatchObject({ ok: true });
    expect(getMessages().confirm).toBeNull();
    const cut = judge(before, image([[key("A"), key("C")], [key("B"), "No"]]));
    await answer(false);
    expect(await cut).toMatchObject({ ok: false, message: "Rejected, so nothing was changed", guarded: true, reason: "rejected" });
  });
});
