import { describe, expect, it } from "vitest";
import type { KeyAction } from "../model/action-types";
import { key, layout, mo } from "../test/image";
import { fixLayout } from "../operations/fixes";
import { checkLayout, findingSignature } from "./layout-check";

const facts = { labels: {} } as unknown as Parameters<typeof fixLayout.run>[2];

describe("what the Guard window fixes by itself", () => {
  it("empties a key that only points at nothing, and leaves one that also types", () => {
    const image = layout().layer("Base", [mo(7), { TapHold: [{ Key: { Hid: "A" } }, { LayerOn: 7 }, {}] } as unknown as KeyAction]).build();
    const fixes = checkLayout({ image, cols: 2 }).findings.flatMap((finding) => (finding.rule === "broken-reference" && finding.fix ? [finding.fix] : []));
    expect(fixes).toEqual([{ fix: "clear-key", layer: 0, offset: 0 }]);
    const fixed = fixLayout.run(image, { fixes }, facts);
    expect(fixed).toMatchObject({ ok: true });
    if (fixed.ok) expect(fixed.image.layers[0]).toEqual(["No", image.layers[0][1]]);
  });

  it("gives the second layer of a name a number", () => {
    const image = layout().layer("Nav", [mo(1)]).layer("Nav", [key("A")]).build();
    const [finding] = checkLayout({ image, cols: 1 }).findings.filter((found) => found.rule === "duplicate-name");
    expect(finding.fix).toEqual({ fix: "number-name", kind: "layer", slot: 1 });
    const fixed = fixLayout.run(image, { fixes: [finding.fix!] }, facts);
    expect(fixed.ok && fixed.image.metadata.map((slot) => slot.name).slice(0, 2)).toEqual(["Nav", "Nav 2"]);
  });

  it("knows a note again only while what it is about is unchanged", () => {
    const of = (second: KeyAction) => layout().layer("Base", ["Transparent", second]).build();
    const image = of("No");
    const signature = (of: typeof image) => checkLayout({ image: of, cols: 2 }).findings.filter((found) => found.rule === "transparent-on-default").map((finding) => findingSignature(finding, { image: of, cols: 2 }));
    expect(signature(image)).toEqual(signature(of("No")));
    // Another key changing leaves the note the same note.
    expect(signature(image)).toEqual(signature(of(key("A"))));
  });
});
