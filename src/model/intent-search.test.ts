import { describe, expect, it } from "vitest";
import { searchByIntent, searchWords } from "./intent-search";

const swap = { keywords: ["swap", "swap keys", "two keys"], title: "Swap two keys" };
const hrm = { keywords: ["hrm", "home row", "mod-tap"], title: "Home-row mods" };
const euro = { keywords: ["€", "special characters"], title: "Type special characters" };
const items = [swap, hrm, euro];

describe("searchWords", () => {
  it("leaves out filler and single letters, and makes plurals singular", () => {
    expect(searchWords("How do I swap my keys?")).toEqual(["swap", "key"]);
    expect(searchWords("Home-row mods")).toEqual(["home", "row", "mod"]);
  });
});

describe("searchByIntent", () => {
  it("finds by keyword and phrase, best first, in the person's words", () => {
    expect(searchByIntent(items, "swap two keys")).toEqual([swap]);
    expect(searchByIntent(items, "home row mods")).toEqual([hrm]);
    expect(searchByIntent(items, "€")).toEqual([euro]);
  });

  it("matches whole words, except the word still being typed", () => {
    expect(searchByIntent(items, "sw ")).toEqual([]);
    expect(searchByIntent(items, "specia")).toEqual([euro]);
  });

  it("finds nothing for an empty search or one of filler only", () => {
    expect(searchByIntent(items, "")).toEqual([]);
    expect(searchByIntent(items, "how do I")).toEqual([]);
  });

  it("leaves out an item far behind the best", () => {
    const keys = { keywords: ["key"], title: "Keys" };
    expect(searchByIntent([swap, keys], "swap two keys")).toEqual([swap]);
  });
});
