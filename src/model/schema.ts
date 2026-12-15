// What a caller that is not TypeScript (a Flow, later an assistant) may hand
// the workbench, said once as JSON Schema (draft 2020-12, ADR 0078): small typed
// parts build each schema, so the compiler knows the type a schema accepts
// (`Infer`) and checks it against a type that exists (`exactly`), and
// `problemWith` checks a value through its nesting, naming the field that is
// wrong and why. A shape used in many places is named once (`named`) and given
// as a `$ref`; `present` gives a schema with the definitions it uses. Pure.

/** The JSON Schema keywords the parts write. */
export interface JsonSchema {
  description?: string;
  type?: "integer" | "string" | "boolean" | "array" | "object" | "null";
  enum?: readonly (string | number | boolean)[];
  const?: string | number | boolean;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  items?: JsonSchema | false;
  prefixItems?: readonly JsonSchema[];
  minItems?: number;
  maxItems?: number;
  properties?: Readonly<Record<string, JsonSchema>>;
  required?: readonly string[];
  additionalProperties?: JsonSchema | false;
  propertyNames?: JsonSchema;
  pattern?: string;
  anyOf?: readonly JsonSchema[];
  $ref?: string;
  $defs?: Readonly<Record<string, JsonSchema>>;
}

declare const accepts: unique symbol;

/** A schema that accepts values of `T` (the type is the compiler's only). */
export type Schema<T> = JsonSchema & { readonly [accepts]: T };

/** The type a schema accepts. */
export type Infer<S> = S extends { readonly [accepts]: infer T } ? T : never;

/** A field that may be left out: `name?: T`. */
export interface Optional<T> {
  optional: Schema<T>;
}
/** A field that may be left out, typed as the wire types type one: `name: T | undefined`. */
export interface Maybe<T> {
  maybe: Schema<T>;
}
type Field = Schema<unknown> | Optional<unknown> | Maybe<unknown>;
type Simplify<T> = { [K in keyof T]: T[K] } & {};
type FieldType<F> = F extends Optional<infer T> ? T : F extends Maybe<infer T> ? T | undefined : Infer<F>;
type ObjectOf<P extends Record<string, Field>> = Simplify<
  { -readonly [K in keyof P as P[K] extends Optional<unknown> ? K : never]?: FieldType<P[K]> } & {
    -readonly [K in keyof P as P[K] extends Optional<unknown> ? never : K]: FieldType<P[K]>;
  }
>;

const as = <T,>(schema: JsonSchema): Schema<T> => schema as Schema<T>;

// A named schema's ref carries its definition, unlisted, so a check follows it
// and `present` finds it; JSON sees only the `$ref`.
const DEFINITION = Symbol("definition");
type Ref = JsonSchema & { [DEFINITION]?: { name: string; schema: JsonSchema } };
const definitionOf = (schema: JsonSchema) => (schema as Ref)[DEFINITION];
function withDefinition(schema: JsonSchema, definition: { name: string; schema: JsonSchema } | undefined): JsonSchema {
  if (definition) Object.defineProperty(schema, DEFINITION, { value: definition, enumerable: false });
  return schema;
}

/* ---- the parts ------------------------------------------------------------ */

export const integer = (min?: number, max?: number): Schema<number> =>
  as({ type: "integer", ...(min !== undefined ? { minimum: min } : {}), ...(max !== undefined ? { maximum: max } : {}) });

export const text = (maxLength?: number): Schema<string> => as({ type: "string", ...(maxLength !== undefined ? { maxLength } : {}) });

export const flag = (): Schema<boolean> => as({ type: "boolean" });

/** One of these values. */
export const choice = <const V extends readonly (string | number)[]>(values: V): Schema<V[number]> => as({ enum: values });

/** Exactly this value. */
export const literal = <const V extends string | number | boolean>(value: V): Schema<V> => as({ const: value });

export const list = <T,>(item: Schema<T>, size: { min?: number; max?: number } = {}): Schema<T[]> =>
  as({ type: "array", items: item, ...(size.min !== undefined ? { minItems: size.min } : {}), ...(size.max !== undefined ? { maxItems: size.max } : {}) });

/** A fixed list, each place of its own kind. */
export const tuple = <const S extends readonly Schema<unknown>[]>(...items: S): Schema<{ -readonly [K in keyof S]: Infer<S[K]> }> =>
  as({ type: "array", prefixItems: items, items: false, minItems: items.length, maxItems: items.length });

export const optional = <T,>(schema: Schema<T>): Optional<T> => ({ optional: schema });
export const maybe = <T,>(schema: Schema<T>): Maybe<T> => ({ maybe: schema });

/** An object with these fields and no others. */
export function object<const P extends Record<string, Field>>(fields: P): Schema<ObjectOf<P>> {
  const properties: Record<string, JsonSchema> = {};
  const required: string[] = [];
  for (const [name, field] of Object.entries(fields)) {
    if ("optional" in field) properties[name] = field.optional;
    else if ("maybe" in field) properties[name] = field.maybe;
    else {
      properties[name] = field;
      required.push(name);
    }
  }
  return as({ type: "object", properties, required, additionalProperties: false });
}

/** An object of any fields (a Flow's own inputs). */
export const anyObject = (): Schema<Record<string, unknown>> => as({ type: "object" });

/** An object keyed by whole numbers (`"3"`), each value of one kind. */
export const byNumber = <T,>(value: Schema<T>): Schema<Record<number, T>> =>
  as({ type: "object", propertyNames: { pattern: "^(0|[1-9][0-9]*)$" }, additionalProperties: value });

/** Any one of these. */
export const anyOf = <const S extends readonly Schema<unknown>[]>(...variants: S): Schema<Infer<S[number]>> => as({ anyOf: variants });

/** One of these tags, each an object of one field holding its value: `{ "Key": … }` (Rust's enums as JSON). */
export function tagged<const P extends Record<string, Schema<unknown>>>(variants: P): Schema<{ [K in keyof P]: { -readonly [T in K]: Infer<P[K]> } }[keyof P]> {
  return as({ anyOf: Object.entries(variants).map(([tag, value]) => object({ [tag]: value })) });
}

export const nullable = <T,>(schema: Schema<T>): Schema<T | null> => as({ anyOf: [schema, { type: "null" }] });

/** The schema with a description, for a reader who has not seen the screens. */
export function about<T>(schema: Schema<T>, description: string): Schema<T> {
  return as(withDefinition({ ...schema, description }, definitionOf(schema)));
}

/** A shape used in many places, defined once under `name` and given as a `$ref`. */
export function named<T>(name: string, schema: Schema<T>): Schema<T> {
  return as(withDefinition({ $ref: `#/$defs/${name}` }, { name, schema }));
}

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/** The schema, which the compiler checks accepts exactly `T`: no more, no less. */
export const exactly =
  <T,>() =>
  <S extends Schema<unknown>>(schema: S, ..._same: Same<Infer<S>, T> extends true ? [] : [never]): Schema<T> =>
    schema as unknown as Schema<T>;

/** The schema with every named shape it uses in `$defs`, as a caller reads it. */
export function present(schema: JsonSchema): JsonSchema {
  const defs = new Map<string, JsonSchema>();
  const visit = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const definition = definitionOf(node as JsonSchema);
    if (definition && !defs.has(definition.name)) {
      defs.set(definition.name, definition.schema);
      visit(definition.schema);
    }
    for (const child of Object.values(node)) visit(child);
  };
  visit(schema);
  const json = JSON.parse(JSON.stringify(schema)) as JsonSchema;
  return defs.size === 0 ? json : { ...json, $defs: JSON.parse(JSON.stringify(Object.fromEntries(defs))) };
}

/* ---- checking a value ------------------------------------------------------ */

/** What is wrong with a value: the field (`keys[0].action`) and why. */
export interface SchemaProblem {
  field: string;
  problem: string;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const shown = (value: string | number | boolean) => JSON.stringify(value);
const fieldOf = (at: string, name: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? `${at}.${name}` : `${at}[${shown(name)}]`);
const resolved = (schema: JsonSchema): JsonSchema => definitionOf(schema)?.schema ?? schema;

/** The variants of an `anyOf`, nested ones flattened. */
function variantsOf(schema: JsonSchema): JsonSchema[] {
  const own = resolved(schema);
  return own.anyOf ? own.anyOf.flatMap(variantsOf) : [own];
}

function oneOfWords(values: readonly (string | number | boolean)[]): string {
  if (values.length > 12) return `one of the ${values.length} values its schema lists (${values.slice(0, 4).map(shown).join(", ")} …)`;
  return values.length === 1 ? shown(values[0]) : `one of ${values.map(shown).join(", ")}`;
}

/** What a schema asks for, in words. */
function wanted(schema: JsonSchema): string {
  const own = resolved(schema);
  if (own.anyOf) return alternatives(variantsOf(own));
  if (own.const !== undefined) return shown(own.const);
  if (own.enum) return oneOfWords(own.enum);
  switch (own.type) {
    case "integer":
      if (own.minimum !== undefined && own.maximum !== undefined) return `a whole number from ${own.minimum} to ${own.maximum}`;
      return own.minimum !== undefined ? `a whole number from ${own.minimum}` : "a whole number";
    case "string":
      return "a string";
    case "boolean":
      return "true or false";
    case "array":
      return own.prefixItems ? `a list of ${own.prefixItems.length}` : "a list";
    case "null":
      return "null";
    default:
      return "an object";
  }
}

/** The tag field an object variant is told apart by (`kind: "color"`), if it has one. */
function tagOf(variant: JsonSchema): [string, string | number | boolean] | null {
  for (const [name, field] of Object.entries(variant.properties ?? {})) if (field.const !== undefined) return [name, field.const];
  return null;
}

function alternatives(variants: readonly JsonSchema[]): string {
  const values = variants.flatMap((variant) => (variant.const !== undefined ? [variant.const] : variant.enum ?? []));
  const words = values.length > 0 ? [values.length === 1 ? shown(values[0]) : `one of ${values.map(shown).join(", ")}`] : [];
  const objects = variants.filter((variant) => variant.type === "object" && variant.properties);
  const tags = objects.map(tagOf).filter((tag): tag is [string, string | number | boolean] => tag !== null);
  const singles = objects.filter((variant) => !tagOf(variant) && variant.required?.length === 1 && Object.keys(variant.properties ?? {}).length === 1);
  if (tags.length > 0) words.push(`an object whose ${tags[0][0]} is ${oneOfWords(tags.map(([, value]) => value))}`);
  if (singles.length > 0) words.push(`an object of one field, ${oneOfWords(singles.map((variant) => variant.required![0]))}`);
  const others = variants.filter((variant) => variant.const === undefined && !variant.enum && !objects.includes(variant));
  words.push(...others.map(wanted));
  if (objects.length > tags.length + singles.length) words.push("an object");
  return words.length <= 1 ? (words[0] ?? "nothing") : `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

/** The variants a value says it is: by its tag field, by its one field, or by its type. */
function claimed(variants: readonly JsonSchema[], value: unknown): JsonSchema[] {
  if (isObject(value)) {
    const objects = variants.filter((variant) => variant.type === "object");
    const byTag = objects.filter((variant) => {
      const tag = tagOf(variant);
      return tag !== null && value[tag[0]] === tag[1];
    });
    if (byTag.length > 0) return byTag;
    const keys = Object.keys(value).filter((key) => value[key] !== undefined);
    const byFields = objects.filter((variant) => !tagOf(variant) && (variant.required ?? []).every((name) => keys.includes(name)) && keys.every((key) => key in (variant.properties ?? {})));
    return byFields.length > 0 ? byFields : objects.length === 1 ? objects : [];
  }
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value === "number" ? "integer" : typeof value;
  return variants.filter((variant) => variant.type === kind && variant.const === undefined && !variant.enum);
}

/** What is wrong with `value` as `schema` asks, or null when it fits. `field` names the value. */
export function problemWith(schema: JsonSchema, value: unknown, field = "input"): SchemaProblem | null {
  const own = resolved(schema);
  const wrong = (problem: string): SchemaProblem => ({ field, problem });
  if (own.anyOf) {
    const variants = variantsOf(own);
    const problems = variants.map((variant) => problemWith(variant, value, field));
    if (problems.some((problem) => problem === null)) return null;
    const said = claimed(variants, value);
    if (said.length === 1) return problems[variants.indexOf(said[0])];
    // An object whose tag field names no variant: that field is what is wrong.
    const tags = variants.map(tagOf).filter((tag) => tag !== null);
    if (isObject(value) && tags.length > 0 && tags.every(([name]) => name === tags[0][0]) && value[tags[0][0]] !== undefined) {
      return { field: fieldOf(field, tags[0][0]), problem: `must be ${oneOfWords(tags.map(([, tag]) => tag))}` };
    }
    return wrong(`must be ${alternatives(variants)}`);
  }
  if (own.const !== undefined) return value === own.const ? null : wrong(`must be ${shown(own.const)}`);
  if (own.enum) return own.enum.includes(value as string) ? null : wrong(`must be ${oneOfWords(own.enum)}`);
  switch (own.type) {
    case "integer":
      if (!Number.isInteger(value)) return wrong(`must be ${wanted(own)}`);
      if (own.minimum !== undefined && (value as number) < own.minimum) return wrong(`must be at least ${own.minimum}`);
      if (own.maximum !== undefined && (value as number) > own.maximum) return wrong(`must be at most ${own.maximum}`);
      return null;
    case "string":
      if (typeof value !== "string") return wrong("must be a string");
      if (own.maxLength !== undefined && [...value].length > own.maxLength) return wrong(`must be at most ${own.maxLength} characters`);
      return null;
    case "boolean":
      return typeof value === "boolean" ? null : wrong("must be true or false");
    case "null":
      return value === null ? null : wrong("must be null");
    case "array":
      return arrayProblem(own, value, field);
    case "object":
      return objectProblem(own, value, field);
    default:
      return null;
  }
}

function arrayProblem(schema: JsonSchema, value: unknown, field: string): SchemaProblem | null {
  if (!Array.isArray(value)) return { field, problem: `must be ${wanted(schema)}` };
  const count = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
  if (schema.prefixItems && value.length !== schema.prefixItems.length) return { field, problem: `must hold ${count(schema.prefixItems.length)}` };
  if (schema.minItems !== undefined && value.length < schema.minItems) return { field, problem: `must hold at least ${count(schema.minItems)}` };
  if (schema.maxItems !== undefined && value.length > schema.maxItems) return { field, problem: `must hold at most ${count(schema.maxItems)}` };
  for (const [index, item] of value.entries()) {
    const each = schema.prefixItems?.[index] ?? schema.items;
    const problem = each ? problemWith(each, item, `${field}[${index}]`) : null;
    if (problem) return problem;
  }
  return null;
}

function objectProblem(schema: JsonSchema, value: unknown, field: string): SchemaProblem | null {
  if (!isObject(value)) return { field, problem: "must be an object" };
  // A field set to undefined is left out (a TypeScript caller's optional field).
  const given = Object.keys(value).filter((key) => value[key] !== undefined);
  const properties = schema.properties ?? {};
  for (const name of schema.required ?? []) if (!given.includes(name)) return { field: fieldOf(field, name), problem: "is missing" };
  for (const name of given) {
    const own = properties[name];
    if (own) {
      const problem = problemWith(own, value[name], fieldOf(field, name));
      if (problem) return problem;
    } else if (schema.additionalProperties === false) {
      const known = Object.keys(properties);
      return { field: fieldOf(field, name), problem: `is not a field here${known.length > 0 ? ` (the fields are ${known.join(", ")})` : ""}` };
    } else if (schema.additionalProperties) {
      if (schema.propertyNames?.pattern && !new RegExp(schema.propertyNames.pattern).test(name)) return { field: fieldOf(field, name), problem: "must be named by a whole number" };
      const problem = problemWith(schema.additionalProperties, value[name], fieldOf(field, name));
      if (problem) return problem;
    }
  }
  return null;
}

/** Whether a value fits a schema. */
export const fits = <T,>(schema: Schema<T>, value: unknown): value is T => problemWith(schema, value) === null;
