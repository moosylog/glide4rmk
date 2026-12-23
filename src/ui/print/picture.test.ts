import { describe, expect, it } from "vitest";
import { pictureFileName, pictureSize, resolveCssVars } from "./picture";

describe("the picture of a layer", () => {
  it("has every CSS variable written in, nested ones and fallbacks too", () => {
    const values: Record<string, string> = { "--cap": "#fff", "--ink": "var(--cap)", "--empty": "" };
    const lookup = (name: string) => values[name] ?? "";
    expect(resolveCssVars('<rect fill="var(--cap)" stroke="var(--ink)"/>', lookup)).toBe('<rect fill="#fff" stroke="#fff"/>');
    expect(resolveCssVars("fill: var(--missing, red); a: var(--empty)", lookup)).toBe("fill: red; a: none");
  });

  it("stays valid SVG when a value has double quotes, as a font list does", () => {
    const lookup = () => '"Inter", system-ui, "Segoe UI", sans-serif';
    expect(resolveCssVars('<text font-family="var(--font-sans)">A</text>', lookup)).toBe(
      `<text font-family="'Inter', system-ui, 'Segoe UI', sans-serif">A</text>`,
    );
  });

  it("is named for the layout and the layer, with characters any system keeps", () => {
    expect(pictureFileName("My layout.json", "Base")).toBe("My_layout-Base.png");
    expect(pictureFileName("", "")).toBe("layout.png");
    expect(pictureFileName("a/b:c", "Ebene Ü")).toBe("a_b_c-Ebene_Ü.png");
  });

  it("is as tall as the board is", () => {
    expect(pictureSize("0 0 20 10", 2000)).toEqual({ width: 2000, height: 1000 });
    expect(pictureSize("nonsense", 800)).toEqual({ width: 800, height: 800 });
  });
});
