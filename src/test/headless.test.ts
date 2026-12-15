// Everything a person does in the app, done without the screens (todo 57,
// docs/plans/reviewer-points.md): open a simulated keyboard and a layout file,
// read the state as a Flow or an assistant reads it, run an operation through
// Guard (and answer Guard's question without a dialog), send in Draft and in
// Live, Undo, run a Flow, and call anything by name with JSON input, its shape
// read from the catalog (todo 75).

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it, vi } from "vitest";
import type { KeyAction } from "../model/action-types";
import type { LightingOverlayCell } from "../model/lighting-types";
import { glove80Board } from "../session/mock/glove80";
import type { RynkSession } from "../session/types";
import { describe as describeImage } from "../operations";
import { readFlowFile } from "../operations/flows";
import { guardOf } from "../workbench";
import { callByName, catalog } from "../workbench/calls";
import type { JsonSchema } from "../model/schema";
import { draftGroups, draftSize } from "../workbench/draft/changes";
import { fixtureText, withTestWorkbench } from "./harness";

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

      expect(await io.applyBatch()).toMatchObject({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(key("F13"));
      expect(waiting(state())).toBe(0);

      // Undo after a send puts what you want back; the keyboard waits for the next Send.
      expect(await io.travel("undo")).toMatchObject({ ok: true });
      expect(state().want.layers[0][0]).toEqual(before);
      expect(await keyOn(session, 0, 0)).toEqual(key("F13"));
      expect(await io.applyBatch()).toMatchObject({ ok: true });
      expect(await keyOn(session, 0, 0)).toEqual(before);
    });
  });

  it("Send with nobody to ask leaves a change made on the keyboard since, and keeps yours in the draft", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io, session, state }) => {
      expect(await io.writeKeys([{ layer: 0, row: 0, col: 0, action: key("F13") }])).toMatchObject({ ok: true });
      await session.keymap.setKey(0, 0, 0, key("F14"));
      expect(await io.applyBatch()).toMatchObject({ ok: true, waiting: 1 });
      expect(await keyOn(session, 0, 0)).toEqual(key("F14"));
      expect(waiting(state())).toBeGreaterThan(0);
    });
  });

  it("a single key write is judged by Guard with nobody to ask", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, bundle }) => {
      expect(await io.setKey(0, 0, 1, layerOn(bundle.caps.num_layers + 3))).toMatchObject({ ok: false, guarded: true });
    });
  });

  it("Guard's refusal says what it found, as data a caller can act on", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, bundle }) => {
      const refused = await io.writeKeys([{ layer: 0, row: 0, col: 1, action: layerOn(bundle.caps.num_layers + 3) }]);
      expect(refused).toMatchObject({ reason: "stopped", findings: [expect.objectContaining({ tier: "stop" })] });
    });
  });

  it("switches Draft and Live through io", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io, state }) => {
      expect(io.setLive(true)).toMatchObject({ ok: true });
      expect(state().link.mode).toBe("live");
      expect(io.setLive(false)).toMatchObject({ ok: true });
      expect(state().link.mode).toBe("draft");
    });
  });

  it("sends painted lights in Live after the pause, with no screen", async () => {
    await withTestWorkbench(glove80Board, { mode: "live" }, async ({ io, state }) => {
      expect(await io.paintLights(0, [red])).toMatchObject({ ok: true });
      expect(waiting(state())).toBeGreaterThan(0);
      // The workbench sends what waits once edits pause (LIVE_PAUSE_MS).
      await vi.waitFor(() => expect(waiting(state())).toBe(0), { timeout: 3000 });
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

/** Every place in a schema that says nothing of what it takes. */
function untyped(schema: JsonSchema, at: string): string[] {
  const own = schema.type || schema.enum || schema.const !== undefined || schema.anyOf || schema.$ref ? [] : [at];
  const children = [
    ...Object.entries(schema.properties ?? {}).map(([name, child]) => untyped(child, `${at}.${name}`)),
    ...(schema.items ? [untyped(schema.items, `${at}[]`)] : []),
    ...(schema.prefixItems ?? []).map((child, index) => untyped(child, `${at}[${index}]`)),
    ...(schema.anyOf ?? []).map((child, index) => untyped(child, `${at}|${index}`)),
    ...Object.entries(schema.$defs ?? {}).map(([name, child]) => untyped(child, `$defs.${name}`)),
  ];
  return [...own, ...children.flat()];
}

describe("without the screens: calling by name with JSON input (todo 75)", () => {
  it("every operation's and call's input has a shape a caller can read", () => {
    const ajv = new Ajv2020({ strict: true });
    for (const { name, input } of catalog()) expect(ajv.validateSchema(input), name).toBe(true);
    expect(catalog().flatMap(({ name, input }) => untyped(input, name))).toEqual([]);
  });

  it("checks the input through its nesting and says which field is wrong, as data", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, bundle }) => {
      const before = state().want;
      const refused = await callByName({ bundle, io, state }, "set_keys", { keys: [{ layer: 0, row: 0, col: 0, action: { Single: { Key: { Hid: "Banana" } } } }] });
      expect(refused).toMatchObject({ ok: false, reason: "invalid", input: { field: "input.keys[0].action.Single.Key.Hid" } });
      expect(state().want).toBe(before);
      expect(await callByName({ bundle, io, state }, "set_key", { layer: 0, row: 0, col: 0, action: key("F13") })).toMatchObject({ ok: true, went: "file" });
      expect(state().want.layers[0][0]).toEqual(key("F13"));
    });
  });

  it("imports a layout file by name, as Open does: one commit, judged once, one Undo step, in the draft", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const { session, state } = bench;
      const before = await keyOn(session, 0, 0);
      expect(await callByName(bench, "import_layout", { text: "not a layout" })).toMatchObject({ ok: false, reason: "invalid" });
      // TailorKey's nine layers do not fit the simulated board's four: refused, with the reason in words.
      expect(await callByName(bench, "import_layout", { text: fixtureText("tailorkey") })).toMatchObject({ ok: false, reason: "invalid", message: expect.stringContaining("9") });
      expect(state().history.past).toHaveLength(0);

      const imported = await callByName(bench, "import_layout", { text: fixtureText("plain") });
      expect(imported).toMatchObject({ ok: true, went: "draft", changed_keys: expect.any(Number) });
      expect(JSON.parse(JSON.stringify(imported))).toEqual(imported);
      expect(state().history.past).toHaveLength(1);

      // A Go60 file is converted on the way, and says what it could not place.
      expect(await callByName(bench, "import_layout", { text: fixtureText("go60") })).toMatchObject({ ok: true, notes: expect.arrayContaining([expect.any(String)]) });
      expect(state().history.past).toHaveLength(2);
      expect(waiting(state())).toBeGreaterThan(0);
      expect(await keyOn(session, 0, 0)).toEqual(before);
    });
  });
});
