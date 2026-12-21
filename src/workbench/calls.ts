// What a caller without the screens can call (ADR 0078): every
// operation (ADR 0019) and the io's own calls (a key, Undo and Redo, Send, Draft
// or Live, Discard, a Flow, a file import), each with a name, a description and its input as
// JSON Schema. `call` checks the input through its nesting, then makes the
// call through the io, the path a click takes: judged by Guard, in the draft
// or on the keyboard as the mode says. Flows reach the operations this way
// already (`io.runFlow`); WebMCP (ADR 0090, `offer.ts`) offers this list.

import type { WorkbenchState } from "./state";
import type { ConnectedBundle } from "../session/bundle";
import { KEY_ACTION } from "../model/action-catalog";
import { about, anyObject, flag, integer, object, optional, present, problemWith, text, type JsonSchema, type Schema } from "../model/schema";
import { OPERATIONS, operationCatalog, type OperationName } from "../operations";
import { readFlowFile } from "../operations/flows";
import { DRAFT_AREA, draftGroups } from "./draft/changes";
import type { FlowEnvironment } from "./flows";
import { importLayoutFile } from "./import-file";
import type { WorkbenchIo } from "./io";
import { refused, type ChangeDestination, type IoResult } from "./io-result";
import { NOTHING } from "./query";

/** What a call runs on: the open workbench (its keyboard, io and state), and what a Flow runs in. */
export interface CallContext {
  bundle: ConnectedBundle;
  io: WorkbenchIo;
  state(): WorkbenchState;
  /** Without it, run_flow is refused. */
  flows?: FlowEnvironment;
}

/** What a file import answers: where it went, and what of the file it applied, skipped or changed on the way. */
export interface Imported {
  ok: true;
  went: ChangeDestination;
  changed_keys: number;
  applied: string[];
  skipped: string[];
  /** How the layout differs from the file: approximations, and keys of the other board with no place here. */
  notes: string[];
}

/** What a call answers: the io's answer to it, which says where a change went or why it was refused. */
export type CallResult = IoResult | Imported | Awaited<ReturnType<WorkbenchIo["runFlow"]>>;

interface IoCall<Input> {
  description: string;
  input: Schema<Input>;
  run(context: CallContext, input: Input): CallResult | Promise<CallResult>;
}

const call = <Input,>(entry: IoCall<Input>): IoCall<Input> => entry;

const IO_CALLS = {
  set_key: call({
    description: "Sets one key to an action, judged by Guard as a click is: in Draft it waits for Send, in Live it goes to the keyboard at once.",
    input: object({
      layer: about(integer(0), "The key's layer, by its slot from 0."),
      row: about(integer(0), "The key's row in the keyboard's matrix."),
      col: about(integer(0), "The key's column in the keyboard's matrix."),
      action: KEY_ACTION,
    }),
    run: ({ io }, { layer, row, col, action }) => io.setKey(layer, row, col, action),
  }),
  undo: call({
    description: "Undoes the last change to the layout; in Live the keyboard follows.",
    input: NOTHING,
    run: ({ io }) => io.travel("undo"),
  }),
  redo: call({
    description: "Makes the last undone change again; in Live the keyboard follows.",
    input: NOTHING,
    run: ({ io }) => io.travel("redo"),
  }),
  send: call({
    description:
      "Sends what waits in the draft to the keyboard: only what differs from a fresh read. A change made on the keyboard since is not overwritten: it stays in the draft.",
    input: NOTHING,
    run: ({ io }) => io.applyBatch(),
  }),
  set_live: call({
    description: "Switches between Draft (changes wait for send) and Live (each change goes to the keyboard at once). Live is refused while the draft has changes.",
    input: object({ live: about(flag(), "true for Live, false for Draft.") }),
    run: ({ io }, { live }) => io.setLive(live),
  }),
  discard: call({
    description: "Drops changes that wait in the draft: one group as the draft query lists them, or all of them; what the keyboard holds stays.",
    input: object({
      area: optional(about(DRAFT_AREA, "The group's area; left out drops the whole draft.")),
      layer: optional(about(integer(0), "The group's layer, for a group on one.")),
    }),
    run({ io, state }, { area, layer }) {
      if (area === undefined) return io.discard();
      const group = draftGroups(state()).find((each) => each.area === area && each.layer === layer);
      return group ? io.discard(group) : refused("nothing", `nothing in the draft is in ${area}${layer === undefined ? "" : ` on layer ${layer}`}`);
    },
  }),
  import_layout: call({
    description:
      "Imports a layout file onto the open layout, as Open does: its keys, behaviors, lights and settings over what you have, converted when the file is for the other MoErgo board. Guard judges it once, as one change and one Undo step; in Draft it waits for Send.",
    input: object({ text: about(text(), "The file's contents: a GLIDE4RMK TOML file or a MoErgo layout (JSON).") }),
    async run(context, { text: file }) {
      const result = await importLayoutFile(context, file);
      if (!result.ok) return result;
      const { changedKeys, applied, skipped } = result.layout;
      return { ok: true, went: result.went, changed_keys: changedKeys, applied, skipped, notes: result.file.notes.map(({ location, message }) => (location ? `${location}: ${message}` : message)) };
    },
  }),
  run_flow: call({
    description: "Runs a Flow (a script of operations, ADR 0025) on the layout: its changes are judged by Guard and made as one change, one Undo step.",
    input: object({
      text: about(text(), "The Flow's file, as TOML."),
      values: optional(about(anyObject(), "The Flow's own inputs, by their names.")),
    }),
    run({ io, flows }, { text: source, values }) {
      if (!flows) return refused("unsupported", "this caller has no Flow environment");
      const read = readFlowFile(source, "flow.flows");
      return read.ok ? io.runFlow(read.flow, values ?? {}, flows) : refused("invalid", read.message);
    },
  }),
};

export type CallName = OperationName | keyof typeof IO_CALLS;

/** One entry of the catalog: an operation or one of the io's own calls. */
export interface CallInfo {
  name: string;
  /** An operation (a change to the layout as one step) or one of the io's own calls. */
  kind: "operation" | "call";
  description: string;
  /** What it takes, as JSON Schema with the shapes it names in `$defs`. */
  input: JsonSchema;
}

/** Everything a caller can call, by name: the operations, then the io's own calls. */
export function catalog(): CallInfo[] {
  return [
    ...operationCatalog().map((entry): CallInfo => ({ ...entry, kind: "operation" })),
    ...Object.entries(IO_CALLS).map(([name, { description, input }]): CallInfo => ({ name, kind: "call", description, input: present(input) })),
  ];
}

/** Calls an operation or one of the io's own calls by name with JSON input, as a click would. */
export async function callByName(context: CallContext, name: string, input: unknown): Promise<CallResult> {
  if (Object.hasOwn(IO_CALLS, name)) {
    const entry = IO_CALLS[name as keyof typeof IO_CALLS] as IoCall<unknown>;
    const problem = problemWith(entry.input, input);
    if (problem) return { ...refused("invalid", `${name}: ${problem.field} ${problem.problem}`), input: problem };
    return entry.run(context, input);
  }
  if (Object.hasOwn(OPERATIONS, name)) return context.io.apply(name as OperationName, input as never);
  return refused("unsupported", `there is nothing called ${name}`);
}
