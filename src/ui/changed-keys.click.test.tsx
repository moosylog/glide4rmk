// @vitest-environment happy-dom
// A file marks the keys that are not in the saved file yet.

import { describe, expect, it } from "vitest";
import { mountWorkbench } from "../test/mount";
import { useUnsaved } from "./shared/useUnsaved";
import { useUnwritten } from "./shared/saved-file";
import { useWorkbench } from "./shared/state";

const key = { kind: "key", layer: 0, offset: 0 } as const;

function Marks() {
  const { state } = useWorkbench();
  const { markSaved } = useUnsaved(true, state, "a.toml");
  const unwritten = useUnwritten();
  return (
    <>
      <p>{unwritten(key) ? "marked" : "clean"}</p>
      <button type="button" onClick={() => markSaved({ want: state.want, notes: state.notes, name: "a.toml" })}>Saved</button>
    </>
  );
}

describe("changed keys in a file", () => {
  it("marks an edited key until the file is saved", async () => {
    const page = await mountWorkbench(<Marks />, { fixture: "plain", mode: "draft" });
    expect(page.shows(/clean/)).toBeTruthy();
    await page.run(() => page.bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: "No" }]));
    await page.until(() => page.shows(/marked/), "the mark");
    await page.click(page.button("Saved"));
    expect(page.shows(/clean/)).toBeTruthy();
  });
});
