// What the open workbench offers a tool-calling assistant (WebMCP, ADR 0090):
// the catalog's calls (`catalog()`, calls.ts) and the read-only queries
// (`queries()`, queries.ts) as one list of tools, each with a name, a
// description, its input as JSON Schema and a `run` that takes JSON. It is
// only a list over the host: a call is made through `callByName`, so it goes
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

/** The calls and the queries of this workbench, by name. `run_flow` is offered only where a Flow can run (`context.flows`). */
export function offeredTools(context: CallContext): OfferedTool[] {
  const calls = catalog()
    .filter(({ name }) => name !== "run_flow" || context.flows)
    .map(({ name, description, input }): OfferedTool => ({
      name,
      description,
      inputSchema: input,
      readOnly: false,
      run: (given) => callByName(context, name, given ?? {}),
    }));
  const reads = queries().map(({ name, description, input }): OfferedTool => ({
    name,
    description,
    inputSchema: input,
    readOnly: true,
    run: (given) => runQuery({ state: context.state(), bundle: context.bundle }, name, given ?? {}),
  }));
  return [...calls, ...reads];
}
