// What the app offers a tool-calling assistant (WebMCP, ADR 0090):
// the catalog's calls (`catalog()`, calls.ts) and the read-only queries
// (`queries()`, queries.ts) as one list of tools, each with a name, a
// description, its input as JSON Schema and a `run` that takes JSON. It is
// only a list over the host, asked for at each run (with none open, a tool says
// so): a call is made through `callByName`, so it goes
// through the io as a click does (judged by Guard, in the draft or on the
// keyboard as the mode says), and a query through `runQuery`, which writes
// nothing. It adds no call of its own. Nothing here knows a browser: the page's
// registration is `ui/webmcp.ts`. Pure over the host.

import type { JsonSchema } from "../model/schema";
import { callByName, catalog, type CallContext } from "./calls";
import { queries, runQuery } from "./queries";

/** One tool as an assistant sees it. */
export interface OfferedTool {
  name: string;
  description: string;
  inputSchema: JsonSchema;
  /** True for a query: it reads and never changes anything. */
  readOnly: boolean;
  /** Makes the call or reads the query; the answer is data: `{ ok: true … }` or why it was refused. */
  run(input: unknown): Promise<unknown>;
}

/** What a tool answers while no workbench is open. */
export const NO_WORKBENCH = {
  ok: false,
  reason: "no-layout",
  message: "No keyboard or layout file is open in GLIDE4RMK. Connect a keyboard or open a layout file, then try again.",
} as const;

/** The calls and the queries, by name; each runs on the workbench `current` gives then.
 *  `run_flow` is offered only with `flows`, where a Flow can run. */
export function offeredTools(current: () => CallContext | null, flows = false): OfferedTool[] {
  const on = (run: (context: CallContext) => unknown) => async () => {
    const context = current();
    return context ? run(context) : NO_WORKBENCH;
  };
  const calls = catalog()
    .filter(({ name }) => name !== "run_flow" || flows)
    .map(({ name, description, input }): OfferedTool => ({
      name,
      description,
      inputSchema: input,
      readOnly: false,
      run: (given) => on((context) => callByName(context, name, given ?? {}))(),
    }));
  const reads = queries().map(({ name, description, input }): OfferedTool => ({
    name,
    description,
    inputSchema: input,
    readOnly: true,
    run: (given) => on((context) => runQuery({ state: context.state(), bundle: context.bundle }, name, given ?? {}))(),
  }));
  return [...calls, ...reads];
}
