// What a caller without the screens can read: one list of named
// read-only queries, each with a description and its input and output as JSON
// Schema (ADR 0078). A query reads what you want, what the draft holds and
// what the keyboard reports; three ask the keyboard (a split half, the cable
// policy, the split link's latency), as the Device screen does through them.
// It never writes, never dispatches and never touches the draft or the
// history. Flows read the layout's queries in `$view` (`flowView`); WebMCP
// (ADR 0090, `offer.ts`) offers this list beside `catalog()` (`calls.ts`).

import { present, problemWith, type JsonSchema } from "../model/schema";
import { refused, type Refusal } from "./io-result";
import { NoKeyboard, type Query, type QuerySource } from "./query";
import { LAYOUT_QUERIES } from "./queries-layout";
import { REPORT_QUERIES } from "./queries-reports";

const QUERIES = { ...LAYOUT_QUERIES, ...REPORT_QUERIES };

export type QueryName = keyof typeof QUERIES;
type Parts<N extends QueryName> = (typeof QUERIES)[N] extends Query<infer Input, infer Output, infer Source> ? { input: Input; output: Output; source: Source } : never;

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
    const { description, input, output } = QUERIES[name];
    return { name, description, input: present(input), output: present(output) };
  });
}

/** Reads a query from TypeScript, typed by its name: what it read, or a rejection saying why it could not. */
export async function ask<N extends QueryName>(source: Parts<N>["source"], name: N, input: Parts<N>["input"]): Promise<Parts<N>["output"]> {
  const entry = QUERIES[name] as Query<Parts<N>["input"], Parts<N>["output"], Parts<N>["source"]>;
  return entry.read(source, input);
}

/** A query's answer to a JSON caller: what it read, or why it could not. */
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
    if (error instanceof NoKeyboard) return refused("unsupported", error.message);
    return refused("failed", error instanceof Error ? error.message : String(error));
  }
}
