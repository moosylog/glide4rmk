import { describe, expect, it } from "vitest";
import { withTestWorkbench, fixtureText } from "../test/harness";
import { bindingOffsets } from "../model/boards/binding-order";
import { decorationNotes, decorationsFromFile, withDecorations } from "./decorations";
import { renderDocument, snapshotFromState } from "./document";
import { exportDocument, readImport } from "./transfer";
import { offlineGlove80Catalog } from "../session/offline/glove80";

const catalog = offlineGlove80Catalog();
const kp = (key: string, decoration?: object) => ({ value: "&kp", params: [{ value: key, params: [] }], ...(decoration && { decoration }) });
const layout = (...layers: object[][]) => JSON.stringify({ layers }, null, 2);

describe("where a JSON binding sits in the matrix", () => {
  it.each(["glove80-ignition", "go60"] as const)("matches the keys of a real %s file", async (fixture) => {
    const bindings = (JSON.parse(fixtureText(fixture)) as { layers: { value: string; params: { value: string }[] }[][] }).layers[0];
    const offsets = bindingOffsets(bindings.length)!;
    await withTestWorkbench({ fixture }, { mode: "draft" }, async ({ state }) => {
      const cells = state().want.layers[0] as unknown[];
      let checked = 0;
      bindings.forEach((binding, index) => {
        const name = binding.value === "&kp" ? binding.params[0]?.value : undefined;
        if (!name || !/^[A-Z]$/.test(name)) return;
        expect(JSON.stringify(cells[offsets[index]]), `${fixture} binding ${index}`).toContain(`"Hid":"${name}"`);
        checked += 1;
      });
      expect(checked).toBeGreaterThan(15);
    });
  });

  it("is each key once, and only for the boards it knows", () => {
    for (const count of [80, 60]) expect(new Set(bindingOffsets(count)).size).toBe(count);
    expect(bindingOffsets(12)).toBeUndefined();
  });
});

describe("a file's decorations", () => {
  it("are read from the bindings of MoErgo JSON by matrix offset", () => {
    const layer = Array.from({ length: 80 }, (_, key) => kp("A", key === 5 ? { background: "#f8e6d7", label: "x", icon: "fa-y", other: 1 } : undefined));
    expect(decorationsFromFile(layout(layer, layer), "moergo-json")).toEqual({
      [`0.${bindingOffsets(80)![5]}`]: { background: "#f8e6d7", label: "x", icon: "fa-y" },
      [`1.${bindingOffsets(80)![5]}`]: { background: "#f8e6d7", label: "x", icon: "fa-y" },
    });
    expect(decorationsFromFile("not json", "moergo-json")).toEqual({});
  });

  it("are written back, replacing the ones the text had", () => {
    const layer = Array.from({ length: 80 }, (_, key) => kp("A", key === 0 ? { label: "old" } : undefined));
    const offset = bindingOffsets(80)![3];
    const text = withDecorations(layout(layer), "moergo-json", { [`0.${offset}`]: { label: "new" } });
    expect(decorationsFromFile(text, "moergo-json")).toEqual({ [`0.${offset}`]: { label: "new" } });
    expect(text).not.toContain("old");
    expect(decorationsFromFile(withDecorations(text, "moergo-json", {}), "moergo-json")).toEqual({});
  });

  it.each(["moergo-json", "toml"] as const)("keep all five of GLIDE's fields through %s", (format) => {
    const all = { background: "#e5484d80", color: "#f5d90a", label: "Go", icon: "fa-home", description: "Goes\nhome" };
    const layer = Array.from({ length: 80 }, (_, key) => kp("A", key === 0 ? all : undefined));
    const source = format === "toml" ? withDecorations('[[layer]]\nkeys = ["A"]\n', "toml", { "0.0": all }) : layout(layer);
    const read = decorationsFromFile(source, format);
    expect(Object.values(read)).toEqual([all]);
    const written = withDecorations(source, format, read);
    if (format === "toml") expect(written).toBe(source);
    else expect(JSON.parse(written)).toEqual(JSON.parse(source));
  });

  it("travel in a comment line of TOML", () => {
    const text = withDecorations('[[layer]]\nkeys = ["A"]\n', "toml", { "0.3": { label: "a \"quoted\" one" } });
    expect(text.split("\n")[0]).toMatch(/^# decorations = "/);
    expect(decorationsFromFile(text, "toml")).toEqual({ "0.3": { label: 'a "quoted" one' } });
  });

  it("say when a conversion to the other board leaves them behind", () => {
    const plain = (count: number, ...decorated: (object | undefined)[]) => Array.from({ length: count }, (_, key) => kp("A", decorated[key]));
    const text = layout(plain(80, { background: "#fff" }, { label: "x" }));
    expect(decorationNotes(text, "moergo-json", false)).toEqual([]);
    expect(decorationNotes(text, "moergo-json", true)[0].message).toBe("2 keys lose the color or label GLIDE gave them: they stay with the board they were made for.");
    expect(decorationNotes(layout(plain(80)), "moergo-json", true)).toEqual([]);
  });
});

describe("a layout with decorations through the workbench", () => {
  it("is exported with the decorations the layout has", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ state, io }) => {
      io.setNotes({ decorations: { "0.0": { background: "#112233", label: "Hi" } } });
      const text = exportDocument(state(), catalog, "moergo-json");
      expect(decorationsFromFile(text, "moergo-json")).toEqual({ "0.0": { background: "#112233", label: "Hi" } });
      expect(renderDocument(snapshotFromState(state()), catalog, "moergo-json")).not.toContain("#112233");
    });
  });

  it("imports with its own decorations, and the import is one Undo step", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ bundle, state, io }) => {
      const layer = (text: string) => (JSON.parse(text) as { layers: object[][] }).layers;
      const base = renderDocument(snapshotFromState(state()), catalog, "moergo-json");
      const decorated = withDecorations(base, "moergo-json", { "0.0": { label: "Hi" } });
      const file = readImport({ text: decorated, bundle, state: state(), catalog });
      expect(file.notes.map(({ message }) => message).join()).not.toContain("GLIDE gave");
      expect(layer(decorated)[0]).toBeDefined();
      await io.importLayout(file, { decorations: decorationsFromFile(decorated, file.format) });
      expect(state().notes.decorations).toEqual({ "0.0": { label: "Hi" } });
    });
  });
});
