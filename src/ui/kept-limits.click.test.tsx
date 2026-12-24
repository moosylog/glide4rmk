// @vitest-environment happy-dom
// A keyboard's limits are kept for its board's files; a file or a simulated
// board keeps none.

import { describe, expect, it } from "vitest";
import { openOfflineLayout } from "../session/offline/document";
import { openTestWorkbench } from "../test/harness";
import { keepLimits, keptLimits } from "./kept-limits";

describe("kept limits", () => {
  it("keeps what a connected keyboard reports, and holds its board's files to it", async () => {
    const bench = await openTestWorkbench({ fixture: "plain" }, { mode: "draft" });
    keepLimits(bench.bundle);
    expect(keptLimits("glove80")).toBeUndefined();

    keepLimits({ ...bench.bundle, session: { ...bench.session, kind: "webhid" }, caps: { ...bench.bundle.caps, max_forks: 12 } });
    expect(keptLimits("glove80")).toMatchObject({ forks: 12, macroBytes: 256 });
    const opened = openOfflineLayout("glove80", keptLimits);
    expect(opened.workspace.limits).toBe("keyboard");
    expect((await opened.session.device.capabilities()).max_forks).toBe(12);
    expect(openOfflineLayout("go60", keptLimits).workspace.limits).toBe("standard");
    await opened.session.close();
    await bench.close();
  });
});
