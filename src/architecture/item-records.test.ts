// A kind of stored item that has a record (src/sync/kinds, ADR 0076) is named
// nowhere else: not by the write path, the draft, the layer planner or the
// file import and export, which go through the record. Its image field, the
// session call it makes and the test helpers' empty boards are the only other
// places. So a new item is its record and its session call (todo 71).

import { describe, expect, it } from "vitest";
import { WHOLE_ITEMS } from "../sync/kinds";
import { readSourcesUnder } from "./sources";

/** Where a record-defined item may still be named, besides its record. */
const ALLOWED = [
  "src/sync/kinds/",
  "src/sync/image.ts", // its field of the image
  "src/session/", // the session call it makes, and the simulated boards
  "src/vendor/", // the generated wire and file types
  "src/test/", // the test helpers' empty boards
];

const production = (path: string) => !/\.test\.(ts|tsx)$/.test(path);

describe("each record-defined item is named only in its record", () => {
  const files = Object.entries(readSourcesUnder("src")).filter(([path]) => production(path) && !ALLOWED.some((place) => path.startsWith(place)));

  it.each(WHOLE_ITEMS.map((item) => [item.kind, item] as const))("%s", (_kind, item) => {
    const names = [item.kind, ...(item.file ? [item.file.key] : [])];
    const found = files.filter(([, text]) => names.some((name) => new RegExp(`\\b${name}\\b`).test(text))).map(([path]) => path);
    expect(found, `Go through the record in src/sync/kinds instead of naming ${names.join(" or ")}`).toEqual([]);
  });
});
