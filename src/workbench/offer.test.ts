// What an assistant is offered (ADR 0090): the catalog's calls and the queries,
// nothing more, and a call and a query run through the same path as a click.

import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import type { KeyAction } from "../model/action-types";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { catalog } from "./calls";
import { offeredTools } from "./offer";
import { queries } from "./queries";

const f13 = { Single: { Key: { Hid: "F13" } } } as unknown as KeyAction;
const ajv = new Ajv2020({ strict: true });

describe("offeredTools", () => {
  it("lists the catalog's calls and the queries, once each, with a valid input schema", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const offered = offeredTools({ bundle: bench.bundle, io: bench.io, state: bench.state });
      const names = offered.map(({ name }) => name);
      expect(new Set(names).size).toBe(names.length);
      const calls = catalog().map(({ name }) => name).filter((name) => name !== "run_flow");
      expect(offered.filter(({ readOnly }) => !readOnly).map(({ name }) => name)).toEqual(calls);
      expect(offered.filter(({ readOnly }) => readOnly).map(({ name }) => name)).toEqual(queries().map(({ name }) => name));
      for (const { name, inputSchema } of offered) expect(() => ajv.compile(inputSchema), name).not.toThrow();
    });
  });

  it("offers run_flow only where a Flow can run", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const { bundle, io, state, flows } = bench;
      expect(offeredTools({ bundle, io, state }).some(({ name }) => name === "run_flow")).toBe(false);
      expect(offeredTools({ bundle, io, state, flows }).some(({ name }) => name === "run_flow")).toBe(true);
    });
  });

  it("makes a call as a click does, and a query reads what it changed", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const tools = new Map(offeredTools(bench).map((tool) => [tool.name, tool]));
      const before = await bench.session.keymap.readAll();

      const made = await tools.get("set_key")!.run({ layer: 0, row: 0, col: 0, action: f13 });
      expect(made).toMatchObject({ ok: true, went: "draft" });
      expect(await bench.session.keymap.readAll()).toEqual(before);

      const waiting = await tools.get("draft")!.run({});
      expect(waiting).toMatchObject({ ok: true });
      expect(JSON.stringify(waiting)).toContain("keys");
    });
  });

  it("refuses what the catalog refuses: a bad input, a broken key, an unknown name", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const tools = new Map(offeredTools(bench).map((tool) => [tool.name, tool]));
      expect(await tools.get("set_key")!.run({ layer: "zero" })).toMatchObject({ ok: false, reason: "invalid" });
      expect(await tools.get("set_key")!.run({ layer: 0, row: 0, col: 1, action: { Single: { LayerOn: 200 } } })).toMatchObject({ ok: false });
      expect(tools.has("nothing_called_this")).toBe(false);
    });
  });
});
