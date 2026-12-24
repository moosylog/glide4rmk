// @vitest-environment happy-dom
// A file with changes that are not saved: Close asks, and so does a reload or
// a closed tab. Undoing back to the file, or saving it, ends both.

import { describe, expect, it, vi } from "vitest";
import { key } from "../test/image";
import { mountWorkbench } from "../test/mount";
import { MessageHost } from "./shared/messages/MessageHost";
import { TopBar } from "./TopBar";

const Shell = () => (
  <>
    <TopBar areas={[]} current="layout" onArea={() => {}} onKeymap={() => {}} />
    <MessageHost />
  </>
);

/** Whether the browser would ask before leaving the page now. */
const leaveAsks = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

describe("Close, on a file", () => {
  it("closes at once when nothing changed", async () => {
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    const close = vi.spyOn(page.bench.io, "disconnect");
    expect(leaveAsks()).toBe(false);
    await page.click(page.button("Close"));
    expect(close).toHaveBeenCalled();
  });

  it("asks when the file was changed, and keeps it on Keep editing", async () => {
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    const close = vi.spyOn(page.bench.io, "disconnect");
    await page.run(() => page.bench.io.setKey(0, 0, 0, key("Z")));
    expect(leaveAsks()).toBe(true);
    await page.click(page.button("Close"));
    expect(page.shows("Close without saving?")).toBe(true);
    await page.click(page.button("Keep editing"));
    expect(close).not.toHaveBeenCalled();
    await page.click(page.button("Close"));
    await page.click(page.button("Close without saving"));
    expect(close).toHaveBeenCalled();
  });

  it("no longer asks once the file is saved", async () => {
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    await page.run(() => page.bench.io.setKey(0, 0, 0, key("Z")));
    await page.click(page.button(/Save this layout as/));
    await page.until(() => !leaveAsks(), "the save to count");
  });
});
