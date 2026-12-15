// A tool caller without the screens (todo 76): it learns what it can call and
// read from the lists alone, reads the layout through the queries only, makes
// a change with JSON only, is refused by Guard with the reason as data, and
// sees its change through the draft query. Nothing here comes from `ui/`.

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it, vi } from "vitest";
import type { JsonSchema } from "../model/schema";
import { glove80Board } from "../session/mock/glove80";
import { plain36Board } from "../session/mock/plain36";
import type { RynkSession } from "../session/types";
import { callByName, catalog } from "../workbench/calls";
import { queries, runQuery, type QueryName } from "../workbench/queries";
import { withTestWorkbench, type TestBoard, type TestWorkbench } from "./harness";

const ajv = new Ajv2020({ strict: true });

/** Every call made on the session while `run` runs, by method name. */
async function sessionCallsDuring(session: RynkSession, run: () => Promise<void>): Promise<string[]> {
  const made: string[] = [];
  const parts = [session.device, session.keymap, session.lighting, session.combos, session.morse, session.forks, session.macros, session.behavior, session.pointing];
  const spies = parts.flatMap((part) =>
    Object.keys(part).flatMap((method) => {
      const ops = part as unknown as Record<string, unknown>;
      if (typeof ops[method] !== "function") return [];
      const original = ops[method] as (...args: unknown[]) => unknown;
      return [vi.spyOn(ops as Record<string, (...args: unknown[]) => unknown>, method).mockImplementation((...args) => (made.push(method), original(...args)))];
    }),
  );
  try {
    await run();
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
  return made;
}

/** Reads a query as a JSON caller does, and checks the answer against the output schema it was promised. */
async function read(bench: TestWorkbench, name: QueryName, input: unknown = {}) {
  const answer = await runQuery({ state: bench.state(), bundle: bench.bundle }, name, input);
  if (!answer.ok) throw new Error(`${name}: ${answer.message}`);
  const output = queries().find((entry) => entry.name === name)!.output;
  const fits = ajv.compile(output);
  expect(fits(answer.value), `${name}: ${ajv.errorsText(fits.errors)}`).toBe(true);
  return answer.value as never;
}

const BOARDS: Array<[string, TestBoard]> = [
  ["a layout file (the plain fixture)", { fixture: "plain" }],
  ["a layout file without lighting or pointing", { fixture: "plain", board: { lighting: false, pointing: false } }],
  ["a simulated plain 36-key board", plain36Board],
  ["a simulated Glove80", glove80Board],
];

/** The keyboard's own reads, asked only where the Device screen offers them. */
const KEYBOARD_READS = [
  { query: "split_half", input: { slot: 0 }, needs: ["split"], sends: "peripheralStatus" },
  { query: "follow_cable", input: {}, needs: ["bluetooth"], sends: "autoSwitchTransport" },
  { query: "split_latency", input: {}, needs: ["split", "bluetooth"], sends: "splitCentralLatency" },
] as const;

describe("a tool caller without the screens (todo 76)", () => {
  it("finds every call and query named, described, and with valid JSON Schemas", () => {
    const entries = [...catalog().map(({ name, description, input }) => ({ name, description, schemas: [input] })), ...queries().map(({ name, description, input, output }) => ({ name, description, schemas: [input, output] }))];
    for (const { name, description, schemas } of entries) {
      expect(name).toMatch(/^[a-z][a-z_]*$/);
      expect(description.length, name).toBeGreaterThan(20);
      for (const schema of schemas) expect(ajv.validateSchema(schema as JsonSchema), `${name}: ${ajv.errorsText()}`).toBe(true);
    }
    expect(new Set(entries.map(({ name }) => name)).size).toBe(entries.length);
    expect(queries().map(({ name }) => name)).toEqual(
      expect.arrayContaining(["keys", "layers", "combos", "macros", "lights", "rules", "profiles", "draft", "usage", "key", "battery", "connection", "find", "split_half", "follow_cable", "split_latency"]),
    );
  });

  it.each(BOARDS)("on %s: reads through queries only, changes with JSON only, and sees Guard and the draft as data", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async (bench) => {
      const { session, state, dispatched } = bench;
      const before = state();
      const dispatches = dispatched.length;
      const has = new Set(bench.capabilities.list().map(({ id }) => id));
      const asked = KEYBOARD_READS.filter(({ needs }) => needs.every((id) => has.has(id)));
      if (board === glove80Board) expect(asked).toHaveLength(3);

      // Reading sends nothing and changes nothing; only the keyboard's own reads reach it.
      let layers: Array<{ index: number; name: string; default: boolean }> = [];
      let keys: Array<{ index: number; keys: unknown[][] }> = [];
      const calls = await sessionCallsDuring(session, async () => {
        layers = await read(bench, "layers");
        keys = await read(bench, "keys", { layer: layers[0].index });
        for (const name of ["combos", "macros", "lights", "rules", "profiles", "usage", "battery", "connection", "draft"] as const) await read(bench, name);
        await read(bench, "key", { layer: layers[0].index, row: 0, col: 0 });
        expect(await read(bench, "find", { text: layers[0].name })).toMatchObject({ layers: [expect.objectContaining({ index: layers[0].index })] });
        if (session.kind === "offline") {
          expect(await runQuery({ state: state(), bundle: bench.bundle }, "follow_cable")).toMatchObject({ ok: false, reason: "unsupported" });
        } else {
          for (const { query, input } of asked) await read(bench, query, input);
        }
      });
      expect(calls.sort()).toEqual(session.kind === "offline" ? [] : asked.map(({ sends }) => sends).sort());
      expect(state()).toBe(before);
      expect(dispatched.length).toBe(dispatches);
      expect(layers.length).toBeGreaterThan(1);
      expect(keys[0].keys[0].length).toBe(bench.bundle.caps.num_cols);
      expect(await read(bench, "draft")).toMatchObject({ waiting: 0, groups: [] });

      // A change made with JSON only, as an operation's input says.
      const f13 = JSON.parse('{"Single":{"Key":{"Hid":"F13"}}}');
      expect(await callByName(bench, "set_keys", { keys: [{ layer: layers[0].index, row: 0, col: 0, action: f13 }] })).toMatchObject({ ok: true });

      // Guard refuses a key that turns on a layer the keyboard does not have, and says why as data.
      const refusal = await callByName(bench, "set_key", { layer: layers[0].index, row: 0, col: 1, action: { Single: { LayerOn: 200 } } });
      expect(JSON.parse(JSON.stringify(refusal))).toMatchObject({ ok: false, reason: "stopped", guarded: true, findings: [expect.objectContaining({ tier: "stop" })] });

      // The change, and only it, through the draft query and the key query.
      expect(await read(bench, "key", { layer: layers[0].index, row: 0, col: 0 })).toMatchObject({ action: f13 });
      expect(await read(bench, "draft")).toEqual({ mode: "draft", waiting: 1, groups: [{ area: "keys", layer: layers[0].index, count: 1 }] });
    });
  });
});
