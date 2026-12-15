import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { KEY_ACTION } from "./action-catalog";
import { about, anyOf, choice, integer, list, literal, named, object, optional, present, problemWith, tagged, text, tuple } from "./schema";

const place = named("Place", about(object({ row: integer(0), col: integer(0, 9) }), "A key's place."));
const input = object({
  name: about(text(4), "A short name."),
  keys: list(place, { min: 1 }),
  pair: optional(tuple(integer(), choice(["a", "b"]))),
  light: anyOf(object({ kind: literal("off") }), object({ kind: literal("color"), level: integer(0, 100) })),
  action: tagged({ Key: text(), Layer: integer(0) }),
});
const good = { name: "abc", keys: [{ row: 1, col: 2 }], light: { kind: "off" }, action: { Layer: 2 } };

describe("a schema built from parts", () => {
  it("is JSON Schema 2020-12, with each named shape once in $defs", () => {
    const json = present(input);
    expect(new Ajv2020({ strict: true }).validateSchema(json)).toBe(true);
    expect(json.properties?.keys).toEqual({ type: "array", items: { $ref: "#/$defs/Place" }, minItems: 1 });
    expect(Object.keys(json.$defs ?? {})).toEqual(["Place"]);
    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
  });

  it("accepts what a JSON Schema validator accepts, and refuses what it refuses", () => {
    const validate = new Ajv2020({ strict: true }).compile(present(input));
    const cases = [
      good,
      { ...good, pair: [3, "b"] },
      { ...good, name: "toolong" },
      { ...good, keys: [] },
      { ...good, keys: [{ row: 1, col: 10 }] },
      { ...good, light: { kind: "color" } },
      { ...good, action: { Key: 1 } },
      { ...good, extra: true },
    ];
    for (const value of cases) expect(problemWith(input, value) === null, JSON.stringify(value)).toBe(validate(value));
  });

  it("names the field that is wrong, through its nesting, and why", () => {
    expect(problemWith(input, good)).toBeNull();
    expect(problemWith(input, { ...good, keys: [{ row: 1, col: 10 }] })).toEqual({ field: "input.keys[0].col", problem: "must be at most 9" });
    expect(problemWith(input, { ...good, name: undefined })).toEqual({ field: "input.name", problem: "is missing" });
    expect(problemWith(input, { ...good, name: "abcde" })).toEqual({ field: "input.name", problem: "must be at most 4 characters" });
    expect(problemWith(input, { ...good, oops: 1 })).toMatchObject({ field: "input.oops", problem: expect.stringMatching(/^is not a field here/) });
    expect(problemWith(input, { ...good, pair: [1] })).toEqual({ field: "input.pair", problem: "must hold 2 items" });
    // A tagged variant is told apart by its tag, and checked within it.
    expect(problemWith(input, { ...good, light: { kind: "color", level: 101 } })).toEqual({ field: "input.light.level", problem: "must be at most 100" });
    expect(problemWith(input, { ...good, light: { kind: "dim" } })).toEqual({ field: "input.light.kind", problem: 'must be one of "off", "color"' });
    expect(problemWith(input, { ...good, action: { Key: 3 } })).toEqual({ field: "input.action.Key", problem: "must be a string" });
    expect(problemWith(input, { ...good, action: { Mouse: 3 } })).toEqual({ field: "input.action", problem: 'must be an object of one field, one of "Key", "Layer"' });
  });

  it("checks a key action as the keyboard stores it", () => {
    expect(problemWith(KEY_ACTION, { TapHold: [{ Key: { Hid: "A" } }, "No", 2] })).toBeNull();
    expect(problemWith(KEY_ACTION, { TapHold: [{ Key: { Hid: "A" } }, "Yes", 2] }, "action")).toEqual({
      field: "action.TapHold[1]",
      problem: expect.stringMatching(/^must be one of "No", "TriLayerLower", "TriLayerUpper" or an object of one field/),
    });
  });
});
