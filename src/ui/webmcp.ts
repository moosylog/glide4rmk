// WebMCP, the page's side (ADR 0090): offers what `workbench/offer.ts` lists to
// the browser's assistant, while the Assistant setting is on. It is the one
// place that knows the browser's API, which is still moving: the tool manager
// of the current draft (`window.toolManager`, a tool leaves when its signal
// aborts) and the earlier preview (`navigator.modelContext`, left by
// `unregisterTool`). Without either, or with the setting off, nothing is
// offered and nothing is registered.

import { useEffect } from "react";
import type { CallContext } from "../workbench/calls";
import { offeredTools, type OfferedTool } from "../workbench/offer";
import { PREFERENCES, usePreference } from "./preferences";

interface BrowserTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: { readOnlyHint: boolean };
  execute(input: object): Promise<unknown>;
}

interface ToolManager {
  registerTool(tool: BrowserTool, options: { signal: AbortSignal }): unknown;
}

interface ModelContext {
  registerTool(tool: BrowserTool): unknown;
  unregisterTool(name: string): void;
}

interface AssistantHost {
  toolManager?: ToolManager;
  navigator?: { modelContext?: ModelContext };
}

const asBrowserTool = ({ name, description, inputSchema, readOnly, run }: OfferedTool, wrap: (answer: unknown) => unknown): BrowserTool => ({
  name,
  description,
  inputSchema,
  annotations: { readOnlyHint: readOnly },
  execute: async (input) => wrap(await run(input)),
});

/** Offers the workbench's tools to the page's assistant; returns how to take them back. */
export function offerToAssistant(context: CallContext, host: AssistantHost = window as unknown as AssistantHost): () => void {
  const tools = offeredTools(context);
  const { toolManager } = host;
  if (toolManager) {
    const stop = new AbortController();
    for (const tool of tools) void toolManager.registerTool(asBrowserTool(tool, (answer) => answer), { signal: stop.signal });
    return () => stop.abort();
  }
  const modelContext = host.navigator?.modelContext;
  if (!modelContext) return () => {};
  for (const tool of tools) {
    modelContext.registerTool(asBrowserTool(tool, (answer) => ({ content: [{ type: "text", text: JSON.stringify(answer) }] })));
  }
  return () => {
    for (const { name } of tools) modelContext.unregisterTool(name);
  };
}

/** While the Assistant setting is on, the open workbench is offered to the page's assistant. */
export function useAssistant(context: CallContext): void {
  const on = usePreference(PREFERENCES.assistant);
  const { bundle, io, state } = context;
  useEffect(() => (on ? offerToAssistant({ bundle, io, state }) : undefined), [on, bundle, io, state]);
}
