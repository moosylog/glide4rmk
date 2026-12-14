// A kind of stored item that has a record (src/sync/kinds, ADR 0076, 0077) is
// handled through it: the files that read, compare, plan, write, rewrite for a
// layer move, group for Review & send, open a keyboard or put a layout in a
// file never name it. So a new item is its record and its session call
// (todo 71). Features that use an item's value (an operation that edits the
// tri-layer, a screen that shows the auto-mouse layers) name it as they must.
// The file code is checked for the items whose record gives their place in a
// file, with every key of it (the lighting controls' several keys too). The
// items named by index are checked the same way, with the steps they are
// written in.

import { describe, expect, it } from "vitest";
import { WHOLE_ITEMS } from "../sync/kinds";
import { ITEM_RECORDS } from "../sync/kinds/records";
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

/** An item named as the plumbing names one: its kind (`{ kind: "pointing" }`,
 *  `case "pointing"`) or a part passed by name (`set(build, "pointing", …)`,
 *  `both("pointing")`). A file key of more than one word (`hold_trigger_positions`)
 *  is no ordinary name, so any use counts. A member (`session.behavior`) or a
 *  string that names something else (the Review & send area "pointing") is not
 *  the item. */
const named = (name: string) =>
  new RegExp(name.includes("_") ? `\\b${name}\\b` : `(?:kind\\s*:\\s*|case\\s+|\\(\\s*(?:\\w+\\s*,\\s*)?)["']${name}["']`);

describe("the record rule itself", () => {
  it("finds an item named as the plumbing names one, and leaves other uses alone", () => {
    const rule = named("pointing");
    for (const text of ['case "pointing":', '{ kind: "pointing" }', 'set(build, "pointing", value)', 'both("pointing")']) expect(rule.test(text), text).toBe(true);
    for (const text of ["session.pointing.get()", '["keys", "pointing"]', '{ type: "pointing"; id: number }']) expect(rule.test(text), text).toBe(false);
    expect(named("auto_mouse_layers").test("behaviors.auto_mouse_layers")).toBe(true);
  });
});

describe("each record-defined item is named only in its record", () => {
  it.each(WHOLE_ITEMS.map((item) => [item.kind, item] as const))("%s", (_kind, item) => {
    const files = [...PLUMBING, ...(item.file || item.place ? FILE_CODE : [])].map((path) => [path, readSource(path)] as const);
    // A place's keys are the file's (the keyboard's reports may share a field
    // name, `wake_layers`): looked for in the file code only.
    const inFile = (path: string) => FILE_CODE.includes(path);
    const names = [[item.kind, () => true] as const, ...(item.file ? [[item.file.key, () => true] as const] : []), ...(item.place?.keys ?? []).map((key) => [key, inFile] as const)];
    const found = files.flatMap(([path, text]) => names.filter(([name, checked]) => checked(path) && named(name).test(text)).map(([name]) => `${path}: ${name}`));
    expect(found, "Go through the record in src/sync/kinds instead").toEqual([]);
  });
});

describe("each record-defined item named by index is named only in its record", () => {
  const whole = new Set<string>(WHOLE_ITEMS.map(({ kind }) => kind));
  const indexed = ITEM_RECORDS.filter(({ kind }) => !whole.has(kind));
  it("has records to check", () => expect(indexed.length).toBeGreaterThan(0));
  it.each(indexed.map((record) => [record.kind, record] as const))("%s", (_kind, record) => {
    const files = [...PLUMBING, ...(record.file ? FILE_CODE : [])].map((path) => [path, readSource(path)] as const);
    // The read names its parts by what it reads (`READ_PARTS`, the scene table
    // as "scenes"): an indexed item's read is not yet its record's, so there
    // only its kind is looked for. Its file keys are looked for in the file code.
    const notRead = (path: string) => path !== "src/sync/read.ts";
    const inFile = (path: string) => FILE_CODE.includes(path);
    const names = [
      [record.kind, () => true] as const,
      ...record.steps.map((step) => [step, notRead] as const),
      ...(record.file?.keys ?? []).map((key) => [key, inFile] as const),
    ];
    const found = files.flatMap(([path, text]) => names.filter(([name, checked]) => checked(path) && named(name).test(text)).map(([name]) => `${path}: ${name}`));
    expect(found, "Go through the record in src/sync/kinds instead").toEqual([]);
  });
});
