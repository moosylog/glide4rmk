// Everything a person does in the app, done without the screens (todo 57,
// docs/plans/reviewer-points.md): open a simulated keyboard and a layout file,
// read the state as a Flow or an assistant reads it, run an operation through
// Guard (and answer Guard's question without a dialog), send in Draft and in
// Live, Undo, run a Flow. The second block is what a caller without React
// cannot do yet: each is `it.fails`, named after the todo item that fixes it,
// so the item's PR turns it red and flips it to `it`.

import { describe, expect, it } from "vitest";
import type { KeyAction } from "../model/action-types";
import type { LightingOverlayCell } from "../model/lighting-types";
import { glove80Board } from "../session/mock/glove80";
import type { RynkSession } from "../session/types";
import { catalog, describe as describeImage } from "../operations";
import { readFlowFile } from "../operations/flows";
import { guardOf } from "../workbench";
import { draftGroups, draftSize } from "../workbench/draft/changes";
import { withTestWorkbench } from "./harness";

const key = (hid: string) => ({ Single: { Key: { Hid: hid } } }) as unknown as KeyAction;
const layerOn = (layer: number) => ({ Single: { LayerOn: layer } }) as unknown as KeyAction;
const red = { led_id: 3, effect: { Solid: { r: 255, g: 0, b: 0 } } } as unknown as LightingOverlayCell;

async function keyOn(session: RynkSession, layer: number, index: number): Promise<KeyAction | undefined> {
  return (await session.keymap.readAll())[layer]?.actions[index];
}

/** The keys on layer 0 that turn layer 1 on, as one write that clears them all. */
function cutLayer1(layers: KeyAction[][], cols: number) {
  return (layers[0] ?? []).flatMap((action, index) =>
    JSON.stringify(action).includes('"LayerOn":1}') ? [{ layer: 0, row: Math.floor(index / cols), col: index % cols, action: "No" as KeyAction }] : [],
  );
}

const waiting = (state: Parameters<typeof draftGroups>[0]) => draftSize(draftGroups(state));

describe("without the screens: what works today (todo 57)", () => {
  it("opens a simulated Glove80 and reads it as a Flow or an assistant would", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ state, flows, capabilities }) => {
      const view = describeImage(state().want, flows.board);
      expect(view.board.id).toBe("glove80");
      expect(view.layers.length).toBeGreaterThan(0);
      expect(view.board.capabilities).toEqual(capabilities.list().map(({ id }) => id));
      expect(waiting(state())).toBe(0);
    });
  });

  it("opens a layout file on its own offline board, read the same way", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ session, state, flows }) => {
      expect(session.kind).toBe("offline");
      const view = describeImage(state().want, flows.board);
      expect(view.board.id).toBe("glove80");
      expect(view.layers.map(({ name }) => name).length).toBeGreaterThan(1);
    });
  });

  it("runs operations through Guard: a change goes, a broken one stops, a question is answered without a dialog", async () => {
    let answer = false;
    const asked: number[] = [];
    const io = (bundle: { caps: { num_cols: number } }) => ({
      judge: guardOf(bundle.caps.num_cols, {
        ask: async (asks) => {
          asked.push(asks.length);
          return answer;
        },
      }),
    });
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io }, async ({ io, state, bundle }) => {
      const cols = bundle.caps.num_cols;
      expect(await io.apply("set_keys", { keys: [{ layer: 0, row: 0, col: 0, action: key("F13") }] })).toMatchObject({ ok: true });
      expect(state().want.layers[0][0]).toEqual(key("F13"));

      // A stop: a key that turns on a layer the keyboard does not have. Nobody is asked.
      const broken = await io.writeKeys([{ layer: 0, row: 0, col: 1, action: layerOn(bundle.caps.num_layers + 3) }]);
      expect(broken).toMatchObject({ ok: false, guarded: true });
      expect(asked).toEqual([]);

      // A question: clearing every way to layer 1. The caller answers no, then yes.
      const cut = cutLayer1(state().want.layers, cols);
      expect(cut.length).toBeGreaterThan(0);
      expect(await io.writeKeys(cut)).toMatchObject({ ok: false, guarded: true });
      answer = true;
      expect(await io.writeKeys(cut)).toMatchObject({ ok: true });
      expect(asked).toEqual([1, 1]);
      expect(cutLayer1(state().want.layers, cols)).toEqual([]);
    });
  });

  it("sends in Draft: the keyboard changes on Send only, and Undo is a step of what you want", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io, session, state }) => {
      const before = await keyOn(session, 0, 0);
      expect(await io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }])).toMatchObject({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(before);
      expect(waiting(state())).toBe(1);

      expect(await io.applyBatch()).toEqual({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(key("F13"));
      expect(waiting(state())).toBe(0);

      // Undo after a send puts what you want back; the keyboard waits for the next Send.
      expect(await io.travel("undo")).toEqual({ ok: true });
      expect(state().want.layers[0][0]).toEqual(before);
      expect(await keyOn(session, 0, 0)).toEqual(key("F13"));
      expect(await io.applyBatch()).toEqual({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(before);
    });
  });

  it("sends in Live at once, and Undo puts the keyboard back", async () => {
    await withTestWorkbench(glove80Board, { mode: "live" }, async ({ io, session, state }) => {
      const before = await keyOn(session, 0, 0);
      expect(await io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }])).toMatchObject({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(key("F13"));
      expect(state().history.past).toHaveLength(1);
      expect(await io.travel("undo")).toMatchObject({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(before);
    });
  });

  it("runs a Flow through the same door, judged and one Undo step", async () => {
    const read = readFlowFile(
      `runs_on = "glide4rmk"\nuid = "headless"\ntitle = "First key"\nscript = '''\n{operations: [{name: "set_keys", input: {keys: [{layer: .layers[0].index, row: 0, col: 0, action: {"Single": {"Key": {"Hid": "F15"}}}}]}}], report: {message: "done"}}\n'''\n`,
      "shared/headless.flows",
    );
    if (!read.ok) throw new Error(read.message);
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const run = await io.runFlow(read.flow, {}, flows);
      expect(run).toMatchObject({ ok: true });
      expect(state().want.layers[0][0]).toEqual(key("F15"));
      expect(state().history.past).toHaveLength(1);
    });
  });
});

describe("without the screens: what a caller cannot do yet (docs/plans/reviewer-points.md)", () => {
  it.fails("Send with nobody to ask leaves a change made on the keyboard since (todo 68)", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io, session, state }) => {
      expect(await io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }])).toMatchObject({ ok: true });
      await session.keymap.setKey(0, 0, 0, key("F14"));
      // Without the screen's confirmOverwrite, sendStaged writes over it and answers ok.
      await io.applyBatch();
      expect(await keyOn(session, 0, 0)).toEqual(key("F14"));
      expect(waiting(state())).toBeGreaterThan(0);
    });
  });

  it.fails("a single key write is judged by Guard without the screen's wrapper (todo 69)", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, bundle }) => {
      // writeKeys refuses this (above); setKey relies on ui/guard/guardIo.ts and takes it.
      expect(await io.setKey(0, 0, 1, layerOn(bundle.caps.num_layers + 3))).toMatchObject({ ok: false, guarded: true });
    });
  });

  it.fails("Guard's refusal says what it found, as data a caller can act on (todo 69)", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, bundle }) => {
      const refused = await io.writeKeys([{ layer: 0, row: 0, col: 1, action: layerOn(bundle.caps.num_layers + 3) }]);
      expect(refused).toHaveProperty("findings");
    });
  });

  it.fails("Draft and Live are switched through io, not a dispatch (todo 70)", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io }) => {
      expect(typeof (io as unknown as Record<string, unknown>).setLive).toBe("function");
    });
  });

  it.fails("painted lights reach the keyboard in Live without the screen's timer (todo 70)", async () => {
    await withTestWorkbench(glove80Board, { mode: "live" }, async ({ io, state }) => {
      expect(io.paintLights(0, [red])).toEqual({ ok: true });
      await io.realtimeSettled();
      // ui/draft/DraftKeeper.tsx sends what waits 0.6 s after the last change; nothing here does.
      expect(waiting(state())).toBe(0);
    });
  });

  it.fails("every operation's input has a shape a caller can read (todo 75)", () => {
    const untyped = catalog().flatMap(({ name, inputs }) => inputs.filter(({ kind }) => kind === "value").map((field) => `${name}.${field.name}`));
    expect(untyped).toEqual([]);
  });
});
