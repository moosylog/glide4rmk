// @vitest-environment happy-dom
// "+ Add layer": an empty layer after the last one, shown and ready to name.

import { describe, expect, it } from "vitest";
import { mountWorkbench } from "../../test/mount";
import { layerMetadataOf } from "../../workbench/wanted";
import { SidePanel } from "./SidePanel";

const names = (page: Awaited<ReturnType<typeof mountWorkbench>>) =>
  layerMetadataOf(page.state())!.flatMap((slot) => (slot.occupied ? [slot.name] : []));

describe("+ Add layer", () => {
  it("adds an empty layer at the end of a file, shows it and asks for its name", async () => {
    const page = await mountWorkbench(<SidePanel />, { fixture: "plain", mode: "draft" });
    const before = names(page);
    await page.click(page.button("+ Add layer"));
    await page.until(() => names(page).length === before.length + 1, "the new layer");
    expect(names(page)).toEqual([...before, `Layer ${before.length}`]);
    expect(page.state().view.uiLayer).toBe(before.length);
    expect(page.state().want.layers[before.length].every((action) => action === "Transparent")).toBe(true);
    expect(page.page.querySelector<HTMLInputElement>('[aria-label="Layer name"]')!.value).toBe(`Layer ${before.length}`);
  });
});
