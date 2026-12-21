// The page's side of WebMCP (ADR 0090): with no assistant nothing happens; each
// browser API gets the offered tools, and a tool answers with what the
// workbench answers.

import { describe, expect, it, vi } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { offerToAssistant } from "./webmcp";

describe("offerToAssistant", () => {
  it("does nothing without an assistant in the page", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      expect(() => offerToAssistant(bench, {})()).not.toThrow();
    });
  });

  it("registers every tool with the tool manager and takes them back by its signal", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const registered: Array<{ name: string; annotations?: { readOnlyHint: boolean }; execute(input: object): Promise<unknown> }> = [];
      let signal: AbortSignal | undefined;
      const toolManager = { registerTool: vi.fn((tool: (typeof registered)[number], options: { signal: AbortSignal }) => (registered.push(tool), (signal = options.signal))) };
      const stop = offerToAssistant(bench, { toolManager });
      const names = registered.map(({ name }) => name);
      expect(names).toEqual(expect.arrayContaining(["set_key", "undo", "draft", "usage"]));
      expect(registered.find(({ name }) => name === "usage")?.annotations?.readOnlyHint).toBe(true);
      expect(registered.find(({ name }) => name === "set_key")?.annotations?.readOnlyHint).toBe(false);
      expect(await registered.find(({ name }) => name === "undo")!.execute({})).toMatchObject({ ok: false });
      expect(signal?.aborted).toBe(false);
      stop();
      expect(signal?.aborted).toBe(true);
    });
  });

  it("registers with the earlier model context, answers as text, and unregisters", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const registered: Array<{ name: string; execute(input: object): Promise<unknown> }> = [];
      const unregisterTool = vi.fn();
      const stop = offerToAssistant(bench, { navigator: { modelContext: { registerTool: (tool) => void registered.push(tool as never), unregisterTool } } });
      const answer = (await registered.find(({ name }) => name === "usage")!.execute({})) as { content: Array<{ type: string; text: string }> };
      expect(answer.content[0]?.type).toBe("text");
      expect(JSON.parse(answer.content[0]!.text)).toMatchObject({ ok: true });
      stop();
      expect(unregisterTool).toHaveBeenCalledTimes(registered.length);
    });
  });
});
