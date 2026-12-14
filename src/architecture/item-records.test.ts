// A kind of stored item that has a record (src/sync/kinds, ADR 0076) is
// handled through it: the files that read, compare, plan, write, rewrite for a
// layer move, group for Review & send, open a keyboard or put a layout in a
// file never name it. So a new item is its record and its session call
// (todo 71). Features that use an item's value (an operation that edits the
// tri-layer, a screen that shows the auto-mouse layers) name it as they must.
// The file code is checked for the items whose record gives their place in a
// file; a part the file maps several keys onto (the lighting controls) is
// still put there by the file code.

import { describe, expect, it } from "vitest";
import { WHOLE_ITEMS } from "../sync/kinds";
import { readSource } from "./sources";

/** The files every item passes through. */
const PLUMBING = [
  "src/sync/read.ts",
  "src/sync/items.ts",
  "src/sync/plan.ts",
  "src/sync/write.ts",
  "src/workbench/open.ts",
  "src/workbench/initial-state.ts",
  "src/workbench/draft/changes.ts",
  "src/workbench/draft/layer-change.ts",
  "src/layers/management.ts",
  "src/model/workbench-state.ts",
];

/** The files that put a layout in a file and take it out again. */
const FILE_CODE = ["src/config/document.ts", "src/config/import-layout.ts", "src/config/saved-check.ts", "src/config/migration.ts"];

/** An item named as the plumbing names one: a string (`case "behavior"`,
 *  `{ kind: "behavior" }`, `set(build, "behavior", …)`). A file key of more than
 *  one word (`hold_trigger_positions`) is no ordinary name, so any use counts;
 *  a member such as `session.behavior` is a session namespace, not the item. */
const named = (name: string) => new RegExp(name.includes("_") ? `\\b${name}\\b` : `["']${name}["']`);

describe("each record-defined item is named only in its record", () => {
  it.each(WHOLE_ITEMS.map((item) => [item.kind, item] as const))("%s", (_kind, item) => {
    const files = [...PLUMBING, ...(item.file ? FILE_CODE : [])].map((path) => [path, readSource(path)] as const);
    const names = [item.kind, ...(item.file ? [item.file.key] : [])];
    const found = files.flatMap(([path, text]) => names.filter((name) => named(name).test(text)).map((name) => `${path}: ${name}`));
    expect(found, "Go through the record in src/sync/kinds instead").toEqual([]);
  });
});
