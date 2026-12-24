// WebMCP, the page's side (ADR 0090): offers what `workbench/offer.ts` lists to
// the browser's assistant, while the Assistant setting is on. It is the one
// place that knows the browser's API: `document.modelContext`, else the older
// `navigator.modelContext`. A tool leaves when its signal aborts (an older
// build also has `unregisterTool`). The tools are registered once, at app start,
// and act on whichever workbench is open when they are called. Without the API,
// in a frame, or with the setting off, nothing is registered.

import type { CallContext } from "../workbench/calls";
import type { OfferedTool } from "../workbench/offer";
import { PREFERENCES } from "./shared/preferences";

export interface BrowserTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: boolean };
  execute(input: object): Promise<{ content: Array<{ type: "text"; text: string }> }>;
}

interface ModelContext {
  registerTool(tool: BrowserTool, options: { signal: AbortSignal }): unknown;
  unregisterTool?(name: string): unknown;
}

export interface AssistantHost {
  document?: { modelContext?: Partial<ModelContext> };
  navigator?: { modelContext?: Partial<ModelContext> };
  self?: unknown;
  top?: unknown;
}

let workbench: CallContext | null = null;

/** The workbench the tools act on from now; returns how to take it away. */
export function offerWorkbench(context: CallContext): () => void {
  workbench = context;
  return () => {
    if (workbench === context) workbench = null;
  };
}

/** The open workbench, or null on the start screen. */
const offeredWorkbench = (): CallContext | null => workbench;

/** The page's model context; null in a frame or a browser without WebMCP. */
function modelContextOf(host: AssistantHost): ModelContext | null {
  if (host.self !== host.top) return null;
  const found = host.document?.modelContext ?? host.navigator?.modelContext;
  return typeof found?.registerTool === "function" ? (found as ModelContext) : null;
}

const asBrowserTool = ({ name, description, inputSchema, readOnly, run }: OfferedTool): BrowserTool => ({
  name,
  description,
  inputSchema,
  annotations: { readOnlyHint: readOnly },
  execute: async (input) => ({ content: [{ type: "text", text: JSON.stringify(await run(input)) }] }),
});

/** Registers the tools one by one until `signal` aborts, which takes them back. */
async function register(modelContext: ModelContext, signal: AbortSignal): Promise<void> {
  // Loaded only here: the catalog is not part of the start screen's code.
  const { offeredTools } = await import("../workbench/offer");
  for (const tool of offeredTools(offeredWorkbench)) {
    if (signal.aborted) return;
    try {
      await modelContext.registerTool(asBrowserTool(tool), { signal });
    } catch (error) {
      console.warn(`WebMCP: ${tool.name} was not registered`, error);
      continue;
    }
    const remove = () => {
      try {
        // An older build keeps the tool until it is unregistered; a newer one has no such method.
        void Promise.resolve(modelContext.unregisterTool?.(tool.name)).catch(() => {});
      } catch {
        // Already gone with its signal.
      }
    };
    if (signal.aborted) remove();
    else signal.addEventListener("abort", remove, { once: true });
  }
}

/** Keeps the tools registered while the Assistant setting is on; returns how to stop. */
export function startAssistant(host: AssistantHost = window as unknown as AssistantHost): () => void {
  const modelContext = modelContextOf(host);
  if (!modelContext) return () => {};
  let registration: AbortController | null = null;
  const apply = () => {
    const on = PREFERENCES.assistant.get();
    if (on && !registration) {
      registration = new AbortController();
      register(modelContext, registration.signal).catch((error) => console.warn("WebMCP: no tools registered", error));
    } else if (!on && registration) {
      registration.abort();
      registration = null;
    }
  };
  const unsubscribe = PREFERENCES.assistant.subscribe(apply);
  apply();
  return () => {
    unsubscribe();
    registration?.abort();
    registration = null;
  };
}
