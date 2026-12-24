// The page's side of WebMCP (ADR 0090): the tools go to `document.modelContext`,
// else `navigator.modelContext`, once, and run on the workbench that is open.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { PREFERENCES, resetPreferences } from "./shared/preferences";
import { offerWorkbench, startAssistant, type BrowserTool } from "./webmcp";


/** A model context that refuses a name twice and drops a tool when its signal aborts, as Chrome does. */
function fakeModelContext() {
  const tools = new Map<string, BrowserTool>();
  const registerTool = vi.fn(async (tool: BrowserTool, { signal }: { signal: AbortSignal }) => {
    if (tools.has(tool.name)) throw new Error("Duplicate tool name");
    tools.set(tool.name, tool);
    signal.addEventListener("abort", () => tools.delete(tool.name));
  });
  return { tools, registerTool };
}

const listed = (context: ReturnType<typeof fakeModelContext>) => vi.waitFor(() => expect(context.tools.has("usage")).toBe(true));
const answer = async (tool: BrowserTool) => {
  const { content } = await tool.execute({});
  expect(content[0]?.type).toBe("text");
  return JSON.parse(content[0]!.text) as object;
};

describe("startAssistant", () => {
  let stop = () => {};
  beforeEach(() => PREFERENCES.assistant.set(true));
  afterEach(() => {
    stop();
    PREFERENCES.assistant.set(false);
  });

  it("is off until turned on: no tools, then listed without a reload", async () => {
    resetPreferences();
    expect(PREFERENCES.assistant.get()).toBe(false);
    const context = fakeModelContext();
    stop = startAssistant({ document: { modelContext: context } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(context.registerTool).not.toHaveBeenCalled();
    PREFERENCES.assistant.set(true);
    await listed(context);
  });

  it("does nothing without the API, or with no registerTool", () => {
    expect(() => startAssistant({})()).not.toThrow();
    expect(() => startAssistant({ document: { modelContext: {} }, navigator: {} })()).not.toThrow();
  });

  it("does nothing in a frame", async () => {
    const context = fakeModelContext();
    stop = startAssistant({ document: { modelContext: context }, self: {}, top: {} });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(context.registerTool).not.toHaveBeenCalled();
  });

  it("takes document.modelContext first, lists the tools with no workbench open and runs them on the open one", async () => {
    const context = fakeModelContext();
    const older = fakeModelContext();
    stop = startAssistant({ document: { modelContext: context }, navigator: { modelContext: older } });
    await listed(context);
    expect(older.registerTool).not.toHaveBeenCalled();
    expect([...context.tools.keys()]).toEqual(expect.arrayContaining(["set_key", "undo", "draft", "usage"]));
    const usage = context.tools.get("usage")!;
    expect(usage.annotations.readOnlyHint).toBe(true);
    expect(await answer(usage)).toMatchObject({ ok: false, reason: "no-layout" });

    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      const close = offerWorkbench(bench);
      expect(await answer(usage)).toMatchObject({ ok: true });
      close();
    });
    expect(await answer(usage)).toMatchObject({ ok: false, reason: "no-layout" });
  });

  it("falls back to navigator.modelContext", async () => {
    const context = fakeModelContext();
    stop = startAssistant({ navigator: { modelContext: context } });
    await listed(context);
  });

  it("takes the tools back when the setting goes off and registers them again without duplicates", async () => {
    const context = fakeModelContext();
    const unregisterTool = vi.fn();
    const warn = vi.spyOn(console, "warn");
    stop = startAssistant({ document: { modelContext: { ...context, unregisterTool } } });
    await listed(context);
    const count = context.tools.size;
    PREFERENCES.assistant.set(false);
    expect(context.tools.size).toBe(0);
    expect(unregisterTool).toHaveBeenCalledTimes(count);
    PREFERENCES.assistant.set(true);
    await vi.waitFor(() => expect(context.tools.size).toBe(count));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
