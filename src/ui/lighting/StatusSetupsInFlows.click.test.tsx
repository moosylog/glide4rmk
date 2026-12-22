// @vitest-environment happy-dom
// The Lights panel's Status tab points to the status setups that are Flows (ADR 0035,
// 0068): its button opens the Flows window at "Looks & lighting", where the
// board's setups are listed.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { ortho60Board } from "../../session/mock/ortho60";
import { mountWorkbench } from "../../test/mount";
import { FlowsWindow } from "../flows/FlowsWindow";
import { useFlowsOpen } from "../flows/store";
import { LightsStatusTab } from "./LightsStatusTab";

function FlowsWhenOpen() {
  return useFlowsOpen() ? <FlowsWindow /> : null;
}

describe("status setups in Flows", () => {
  it("open Flows at Looks & lighting, with the Glove80's setups", async () => {
    const page = await mountWorkbench(
      <>
        <LightsStatusTab ledId={undefined} />
        <FlowsWhenOpen />
      </>,
      { board: glove80Board, mode: "draft" },
    );
    await page.click(page.button(/status setups in Flows/));
    await page.until(() => page.page.textContent?.includes("MoErgo Magic layer") ?? false, "the MoErgo Magic layer in the list");
    expect(page.page.textContent).toContain("Looks & lighting");
    expect(page.page.textContent).not.toContain("Mirror halves");
  });

  it("are a Go60's too, and a board without MoErgo's setups has no pointer", async () => {
    const go60 = await mountWorkbench(<LightsStatusTab ledId={undefined} />, { fixture: "go60", mode: "draft" });
    expect(go60.button(/Go60 status setups in Flows/)).toBeTruthy();
    await go60.unmount();

    const other = await mountWorkbench(<LightsStatusTab ledId={undefined} />, { board: ortho60Board, mode: "draft" });
    expect(other.page.textContent).not.toContain("status setups in Flows");
  });
});
