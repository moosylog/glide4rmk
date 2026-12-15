// What a caller without the screens can read (todo 76): one list of named
// read-only queries, each with a description and its input and output as JSON
// Schema (ADR 0078). A query reads what you want, what the draft holds and
// what the keyboard reports; a few ask the keyboard (a split half, the cable
// policy, the split link's latency). It never writes, never dispatches and
// never touches the draft or the history. Flows read the layout's queries in
// `$view` (`flowView`); the screens read the keyboard through the same
// entries; WebMCP (todo 48) offers this list beside `catalog()`.

import type { ConnectedBundle, WorkbenchState } from "../model/workbench-state";
import { present, problemWith, type JsonSchema, type Schema } from "../model/schema";
import { LAYOUT_QUERIES } from "./queries-layout";
import { REPORT_QUERIES } from "./queries-reports";
import { refused, type Refusal } from "./io-result";

/** What a query reads: the open workbench's state and the keyboard it is open on. */
export interface QuerySource {
  state: WorkbenchState;
  bundle: ConnectedBundle;
}

/** What the layout's queries read: what you want, and the keyboard's columns. */
export type LayoutSource = { state: Pick<WorkbenchState, "want" | "notes">; cols: number };

export interface Query<Input, Output> {
  description: string;
  input: Schema<Input>;
  output: Schema<Output>;
  read(source: QuerySource, input: Input): Output | Promise<Output>;
}

/** A query, its input and output types checked against its schemas. */
export const query = <Input, Output>(entry: Query<Input, Output>): Query<Input, Output> => entry;

const QUERIES = { ...LAYOUT_QUERIES, ...REPORT_QUERIES };

export type QueryName = keyof typeof QUERIES;

/** One query as the list gives it. */
export interface QueryInfo {
  name: QueryName;
  description: string;
  /** What it takes and what it gives, as JSON Schema with the shapes they name in `$defs`. */
  input: JsonSchema;
  output: JsonSchema;
}

/** Every query, by name. */
export function queries(): QueryInfo[] {
  return (Object.keys(QUERIES) as QueryName[]).map((name) => {
    const { description, input, output } = QUERIES[name] as Query<unknown, unknown>;
    return { name, description, input: present(input), output: present(output) };
  });
}

/** A query's answer: what it read, or why it could not. */
export type QueryResult = { ok: true; value: unknown } | Refusal;

/** Reads a query by name with JSON input; the input is checked against its schema first. */
export async function runQuery(source: QuerySource, name: string, input: unknown = {}): Promise<QueryResult> {
  if (!Object.hasOwn(QUERIES, name)) return refused("unsupported", `there is no query called ${name}`);
  const entry = QUERIES[name as QueryName] as Query<unknown, unknown>;
  const problem = problemWith(entry.input, input);
  if (problem) return { ...refused("invalid", `${name}: ${problem.field} ${problem.problem}`), input: problem };
  try {
    return { ok: true, value: await entry.read(source, input) };
  } catch (error) {
    return refused("failed", error instanceof Error ? error.message : String(error));
  }
}
