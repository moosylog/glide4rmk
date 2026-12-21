// The parts every read-only query is made of: a description, its
// input and output as JSON Schema (ADR 0078), and what it reads. The list is in
// `queries.ts`; the queries in `queries-layout.ts` and `queries-reports.ts`.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { about, integer, object, type Schema } from "../model/schema";

/** What a query reads: the open workbench's state and the keyboard it is open on. */
export interface QuerySource {
  state: WorkbenchState;
  bundle: ConnectedBundle;
}

/** What a query that asks the keyboard itself reads: the session, nothing else. */
export interface KeyboardSource {
  bundle: Pick<ConnectedBundle, "session">;
}

export interface Query<Input, Output, Source = QuerySource> {
  description: string;
  input: Schema<Input>;
  output: Schema<Output>;
  read(source: Source, input: Input): Output | Promise<Output>;
}

/** A query, its input and output types checked against its schemas. */
export const query = <Input, Output, Source = QuerySource>(entry: Query<Input, Output, Source>): Query<Input, Output, Source> => entry;

export const NOTHING = object({});
export const LAYER = about(integer(0), "A layer's slot, from 0.");

/** Why a query that asks the keyboard cannot answer on a layout file. */
export class NoKeyboard extends Error {
  constructor() {
    super("a layout file has no keyboard to ask");
  }
}
