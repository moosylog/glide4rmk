// @vitest-environment happy-dom
// Layout properties → Details → Key mapping (todo 33): a key is sent to another
// place, the choice is kept for the next conversion, and the built-in map comes back.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench } from "../../test/mount";
import { at, transferMap } from "../../model/boards/transfer";
import { keptMapping } from "../board-mapping";
import { ConversionMapping } from "./ConversionMapping";

const choose = (select: HTMLSelectElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")!.set!;
  setter.call(select, value);
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

describe("the Key mapping section", () => {
  it("sends a key elsewhere, keeps it, and goes back to the built-in mapping", async () => {
    const page = await mountWorkbench(<ConversionMapping label="" />, { board: glove80Board, mode: "draft" });
    expect(page.shows("Key mapping")).toBe(true);
    expect(page.shows("Key mapping (yours)")).toBe(false);
    const select = page.page.querySelector<HTMLSelectElement>('[id="map-3,1"]')!;
    expect(select.value).toBe("2,1");
    await page.run(() => choose(select, "0,0"));
    expect(page.shows("Key mapping (yours)")).toBe(true);
    expect(at(keptMapping("glove80", "go60")!.get("3,1")!)).toBe("0,0");
    expect(transferMap("glove80").get("3,1")).toEqual({ row: 2, col: 1 });
    await page.click(page.button("Use the built-in mapping"));
    expect(page.shows("Key mapping (yours)")).toBe(false);
    expect(keptMapping("glove80", "go60")).toBeNull();
  });
});
