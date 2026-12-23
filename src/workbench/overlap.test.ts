// Changes that overlap: a call that answers ok is never lost, whatever else
// arrived while it was being judged or written (ADR 0116).

import { describe, expect, it, vi } from "vitest";
import type { KeyAction } from "../model/action-types";
import type { LightingOverlayCell } from "../model/wire";
import { renderDocument, snapshotFromState } from "../config/document";
import { layersInUse, readImport } from "../config/transfer";
import { offlineGlove80Catalog } from "../session/offline/glove80";
import { withTestWorkbench, type TestWorkbench } from "../test/harness";
import type { IoResult } from "./io-result";
import { lightingDraftFor } from "./lighting-drafts";
import { layerMetadataOf } from "./wanted";

const key = (hid: string) => ({ Single: { Key: { Hid: hid } } }) as unknown as KeyAction;
const red = (led: number) => ({ led_id: led, effect: { Solid: { r: 255, g: 0, b: 0 } } }) as unknown as LightingOverlayCell;
const at = (bench: TestWorkbench, index: number) => bench.state().want.layers[0]![index];

/** A judge whose first answer waits until the test gives it, as Guard's question does. */
function asking() {
  let answer!: (result: IoResult) => void;
  const question = new Promise<IoResult>((resolve) => (answer = resolve));
  let asked = false;
  const judge = () => {
    if (asked) return Promise.resolve<IoResult>({ ok: true });
    asked = true;
    return question;
  };
  return { judge, answer: (result: IoResult = { ok: true }) => answer(result) };
}

describe("overlapping changes", () => {
  it("keeps both of two key writes started together", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async (bench) => {
      const done = await Promise.all([
        bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }]),
        bench.io.writeKeys([{ layer: 0, row: 0, col: 1, action: key("F14") }]),
      ]);
      expect(done).toMatchObject([{ ok: true }, { ok: true }]);
      expect([at(bench, 0), at(bench, 1)]).toEqual([key("F13"), key("F14")]);
    });
  });

  it("keeps an operation and a key write started together", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async (bench) => {
      const done = await Promise.all([
        bench.io.renameLayer(0, "Renamed"),
        bench.io.writeKeys([{ layer: 0, row: 0, col: 1, action: key("F14") }]),
      ]);
      expect(done).toMatchObject([{ ok: true }, { ok: true }]);
      expect(layerMetadataOf(bench.state())?.[0]?.name).toBe("Renamed");
      expect(at(bench, 1)).toEqual(key("F14"));
    });
  });

  it("refuses an import rather than write it over a key changed while Guard asked", async () => {
    const guard = asking();
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io: { judge: guard.judge } }, async (bench) => {
      const { bundle, state, io } = bench;
      const catalog = offlineGlove80Catalog();
      const snapshot = structuredClone(layersInUse(snapshotFromState(state())));
      snapshot.layers[0]![0] = key("F13") as never;
      const text = renderDocument(snapshot, catalog, "toml");
      const importing = io.importLayout(readImport({ text, bundle, state: state(), catalog }));
      expect(await io.setKey(1, 0, 1, key("F14"))).toMatchObject({ ok: true });
      guard.answer();
      expect((await importing).written).toMatchObject({ ok: false });
      expect(at(bench, 0)).not.toEqual(key("F13"));
      expect(bench.state().want.layers[1]![1]).toEqual(key("F14"));
    });
  });

  it.each([
    ["an operation", (bench: TestWorkbench) => bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }])],
    ["a single key", (bench: TestWorkbench) => bench.io.setKey(0, 0, 0, key("F13"))],
  ])("keeps a change that arrives while Guard asks about %s", async (_, first) => {
    const guard = asking();
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io: { judge: guard.judge } }, async (bench) => {
      const waiting = first(bench);
      expect(await bench.io.writeKeys([{ layer: 0, row: 0, col: 1, action: key("F14") }])).toMatchObject({ ok: true });
      guard.answer();
      expect(await waiting).toMatchObject({ ok: true });
      expect([at(bench, 0), at(bench, 1)]).toEqual([key("F13"), key("F14")]);
    });
  });

  it("judges again when the layout changed under the question, and can refuse", async () => {
    let answer!: (result: IoResult) => void;
    let calls = 0;
    const judge = () => {
      calls += 1;
      if (calls === 1) return new Promise<IoResult>((resolve) => (answer = resolve));
      return Promise.resolve<IoResult>(calls === 2 ? { ok: true } : { ok: false, reason: "invalid", message: "no" });
    };
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io: { judge } }, async (bench) => {
      const before = at(bench, 0);
      const waiting = bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }]);
      await bench.io.writeKeys([{ layer: 0, row: 0, col: 1, action: key("F14") }]);
      answer({ ok: true });
      expect(await waiting).toMatchObject({ ok: false });
      expect([at(bench, 0), at(bench, 1)]).toEqual([before, key("F14")]);
    });
  });

  it("keeps both of two paints on one layer", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state }) => {
      const done = await Promise.all([io.paintLights(0, [red(3)]), io.paintLights(0, [red(4)])]);
      expect(done).toMatchObject([{ ok: true }, { ok: true }]);
      expect(Object.keys(lightingDraftFor(state(), 0))).toEqual(expect.arrayContaining(["3", "4"]));
    });
  });

  it("does not undo a change made while Undo waits on Guard", async () => {
    let answer: ((result: IoResult) => void) | null = null;
    let hold = false;
    const judge = () => {
      if (!hold) return Promise.resolve<IoResult>({ ok: true });
      hold = false;
      return new Promise<IoResult>((resolve) => (answer = resolve));
    };
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io: { judge } }, async (bench) => {
      await bench.io.setKey(0, 0, 0, key("F13"));
      hold = true;
      const undoing = bench.io.travel("undo");
      expect(await bench.io.setKey(0, 0, 1, key("F14"))).toMatchObject({ ok: true });
      answer!({ ok: true });
      expect(await undoing).toMatchObject({ ok: false });
      expect([at(bench, 0), at(bench, 1)]).toEqual([key("F13"), key("F14")]);
    });
  });

  it("in Live, has every key that answered ok on the keyboard", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ io, session }) => {
      const keys = ["F13", "F14", "F15"];
      const done = await Promise.all(keys.map((hid, col) => io.writeKeys([{ layer: 0, row: 0, col, action: key(hid) }])));
      expect(done[0]).toMatchObject({ ok: true });
      const held = (await session.keymap.readAll())[0]!.actions;
      done.forEach((result, col) => {
        if (result.ok) expect(held[col]).toEqual(key(keys[col]!));
      });
    });
  });

  it("in Live, a failed send keeps a note set while it ran", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ io, session, state }) => {
      vi.spyOn(session.keymap, "setLayerMetadata").mockImplementationOnce(async () => {
        io.setNotes({ modules: ["kept-module"] });
        throw new Error("busy");
      });
      expect(await io.renameLayer(0, "Renamed")).toMatchObject({ ok: false });
      expect(state().notes.modules).toEqual(["kept-module"]);
    });
  });

  it("in Live, a lighting pick made while an earlier one fails is still written", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ io, session, state }) => {
      const lights = state().want.lightingState!;
      vi.spyOn(session.lighting, "setState").mockImplementationOnce(async () => {
        await Promise.resolve();
        io.setLightingState({ ...lights, output_brightness: 43 });
        throw new Error("busy");
      });
      io.setLightingState({ ...lights, output_brightness: 42 });
      await io.realtimeSettled();
      expect((await session.lighting.state()).output_brightness).toBe(43);
    });
  });
});
