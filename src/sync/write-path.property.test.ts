import { describe, expect, it } from "vitest";
import { mockProvider } from "../session/mock/board";
import { glove80Board } from "../session/mock/glove80";
import type { RynkSession } from "../session/types";
import type { ComboDefinition, KeyAction } from "../model/wire";
import { key, layout, mo } from "../test/image";
import { planSync, readImage, syncTo, type KeyboardImage } from "./index";

// A property test of the write path (ADR 0012, docs/specs/sync.md). A seeded
// generator makes pairs of small images on the simulated Glove80 (the keyboard's
// own image with a few keys, layer names, the default layer and combos changed,
// built with `layout()`), and for each pair syncTo must leave the keyboard
// holding the wanted image, planning again must find nothing, and nothing equal
// to its current value may be written: the keys by whole row, every other item
// by itself. A failing case prints its seed; `PROPERTY_SEED=<seed> npm run t --
// src/sync/write-path.property.test.ts` runs that one case again.

const FEATURES = { scenesSupported: true, conditionalScenesSupported: true, pointingSupported: false, lightingOutputSupported: false, layerMetadata: true };
const CASES = 40;
const ALL_LAYERS = 4294967295;

/** A small deterministic generator (mulberry32): the same seed, the same case. */
function seeded(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (below: number) => Math.floor(next() * below);
  return { int, pick: <T>(list: readonly T[]) => list[int(list.length)], chance: (p: number) => next() < p };
}
type Random = ReturnType<typeof seeded>;

const HID = ["A", "B", "C", "D", "Space", "Enter", "Escape", "Tab", "LShift", "F1"];
const NAMES = ["Base", "Lower", "Magic", "Games", "Nav", "Num", "Mouse", "Fn"];

function action(random: Random): KeyAction {
  const roll = random.int(8);
  if (roll === 0) return "No";
  if (roll === 1) return "Transparent";
  if (roll === 2) return mo(random.int(4));
  return key(random.pick(HID));
}

const emptyCombo = (): ComboDefinition => ({ Actions: { actions: [], output: "No", layers: ALL_LAYERS } }) as ComboDefinition;
function combo(random: Random): ComboDefinition {
  if (random.chance(0.3)) return emptyCombo();
  return { Actions: { actions: [key(random.pick(HID)), key(random.pick(HID))], output: key(random.pick(HID)), layers: ALL_LAYERS } } as ComboDefinition;
}

/** `image` with a few of its keys, names, default layer and combos changed (some to what they already are). */
function mutate(image: KeyboardImage, random: Random, changes: number): KeyboardImage {
  const layers = image.layers.map((cells) => [...cells]);
  const names = image.metadata.map((one) => one.name);
  const combos = [...image.combos];
  let defaultLayer = image.defaultLayer;
  for (let i = 0; i < changes; i += 1) {
    const what = random.int(10);
    if (what < 6) {
      const cells = layers[random.int(layers.length)];
      cells[random.int(cells.length)] = action(random);
    } else if (what < 7) {
      names[random.int(names.length)] = random.pick(NAMES);
    } else if (what < 8) {
      defaultLayer = random.int(layers.length);
    } else {
      combos[random.int(Math.min(combos.length, 4))] = combo(random);
    }
  }
  // The shape is built with layout(): the layers by name, then the default layer and combos.
  const built = layout();
  layers.forEach((cells, index) => built.layer(names[index], cells));
  const small = built.with({ defaultLayer, combos }).build();
  return { ...image, metadata: image.metadata.map((one, index) => ({ ...one, name: small.metadata[index].name })), layers: small.layers, defaultLayer: small.defaultLayer, combos: small.combos };
}

/** The session with every write to the keymap, the combos and the layer metadata listed. */
function recording(session: RynkSession) {
  const writes: { call: string; args: unknown[] }[] = [];
  const watch = <T extends object>(group: string, part: T): T =>
    new Proxy(part, {
      get(target, name, receiver) {
        const value = Reflect.get(target, name, receiver);
        if (typeof value !== "function" || typeof name !== "string" || !/^(set|replace|clear|write|delete|remove|add)/.test(name)) return value;
        return (...args: unknown[]) => (writes.push({ call: `${group}.${name}`, args }), value.apply(target, args));
      },
    });
  const recorded: RynkSession = { ...session, keymap: watch("keymap", session.keymap), combos: watch("combos", session.combos) };
  return { recorded, writes };
}

/** The rows [layer, row] where `from` and `to` differ. */
function differingRows(from: KeyboardImage, to: KeyboardImage, cols: number): string[] {
  const rows: string[] = [];
  to.layers.forEach((cells, layer) => {
    for (let start = 0; start < cells.length; start += cols) {
      const was = JSON.stringify(from.layers[layer].slice(start, start + cols));
      if (was !== JSON.stringify(cells.slice(start, start + cols))) rows.push(`${layer}:${start / cols}`);
    }
  });
  return rows;
}

const held = (image: KeyboardImage) => ({ layers: image.layers, names: image.metadata.map((one) => one.name), defaultLayer: image.defaultLayer, combos: image.combos });

/** Runs one case; says how many items it wrote, so the test can see the cases do write. */
async function oneCase(seed: number): Promise<number> {
  const random = seeded(seed);
  const session = await mockProvider(glove80Board).connect();
  try {
    const { num_cols: cols } = await session.device.capabilities();
    const start = await readImage(session, FEATURES);
    // The pair: what the keyboard holds first, then what is wanted.
    await syncTo(session, start, mutate(start, random, 1 + random.int(8)), FEATURES);
    const now = await readImage(session, FEATURES);
    const want = mutate(now, random, random.int(7));

    const { recorded, writes } = recording(session);
    const steps = planSync(now, want, cols);
    const { readback } = await syncTo(recorded, now, want, FEATURES);

    expect(held(readback), "the read-back is not the wanted image").toEqual(held(want));
    expect(planSync(readback, want, cols), "planning again still finds a step").toEqual([]);

    // Keys by whole row: exactly the rows that differ, each once.
    const rows = writes.filter((one) => one.call === "keymap.setRows").map((one) => `${one.args[0]}:${one.args[1]}`);
    expect([...rows].sort(), "the rows written are not the rows that differ").toEqual(differingRows(now, want, cols).sort());
    // Every other item: only what the plan holds, and nothing when nothing else differs.
    const others = writes.filter((one) => one.call !== "keymap.setRows");
    const planned = steps.filter((step) => step.kind !== "keys").length;
    expect(others.length, `wrote ${others.map((one) => one.call).join(", ")} for ${planned} planned item(s)`).toBeLessThanOrEqual(planned);

    // Wanting what the keyboard holds now writes nothing at all.
    const again = recording(session);
    const second = await syncTo(again.recorded, readback, want, FEATURES);
    expect(again.writes.map((one) => one.call), "an unchanged image was written").toEqual([]);
    expect(second.stored).toBe(0);
    return writes.length;
  } finally {
    await session.close();
  }
}

describe("the write path, on generated pairs of images", () => {
  const only = process.env.PROPERTY_SEED;
  const seeds = only ? [Number(only)] : Array.from({ length: CASES }, (_, index) => 1000 + index);

  it(`writes only the difference and reads back what was wanted (${seeds.length} seeded cases)`, async () => {
    let written = 0;
    for (const seed of seeds) {
      try {
        written += await oneCase(seed);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`write-path property failed for seed ${seed} (rerun it with PROPERTY_SEED=${seed}): ${message}`, { cause: error });
      }
    }
    // The generator must make the write path work, or the checks above hold for nothing.
    if (!only) expect(written, "the generated pairs wrote nothing").toBeGreaterThan(seeds.length);
  }, 120_000);

  it("is deterministic: the same seed makes the same pair", () => {
    const base = layout().layer("Base", [key("A"), key("B")]).vacant().build();
    const a = mutate(base, seeded(7), 5);
    const b = mutate(base, seeded(7), 5);
    expect(a).toEqual(b);
    expect(held(mutate(base, seeded(8), 5))).not.toEqual(held(a));
  });
});
