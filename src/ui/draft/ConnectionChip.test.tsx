import { describe, expect, it } from "vitest";
import type { KeyAction } from "../../model/wire";
import { renderInWorkbench } from "../../test/workbench";
import { ConnectionChip } from "./ConnectionChip";
import { setLink } from "./link";
import { speak } from "../../test/voices";
import { termFor } from "../shared/terms";

const A = { Single: { Key: { Hid: "A" } } } as unknown as KeyAction;
const keyboard = { session: { kind: "webhid" as const }, info: { product_name: "Glove80" } };
/** One key drafted: the keyboard holds nothing there, you want A. */
const drafted = { want: { layers: [[A]] }, base: { layers: [["No" as KeyAction]] } };

describe("the connection chip", () => {
  it("says a file is a file", () => {
    expect(renderInWorkbench(<ConnectionChip />)).toContain("File");
  });

  it("names the keyboard and starts in Draft, with nothing to send", () => {
    const html = renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "draft" } } });
    expect(html).toContain("Glove80");
    expect(html).toContain("Draft");
    expect(html).not.toContain("Review &amp; send");
  });

  it("counts the changes not on the keyboard and offers Review & send", () => {
    const html = renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "draft" }, ...drafted } });
    expect(html).toContain("Review &amp; send");
    expect(html).toMatch(/Review &amp; send<\/span><span[^>]*>Send<\/span><span[^>]*>1<\/span>/);
    // Discard all is in the Review window: no look-alike of Undo in the bar.
    expect(html).not.toContain("Discard");
  });

  it("shows Live without a count", () => {
    const html = renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "live" } } });
    expect(html).toContain("Live");
    expect(html).not.toContain("Review");
  });

  it("in Live, offers Review & send for changes a send left behind", () => {
    const html = renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "live", busy: { batchError: "1 change waits" } }, ...drafted } });
    expect(html).toMatch(/Review &amp; send<\/span><span[^>]*>Send<\/span><span[^>]*>1<\/span>/);
    expect(html).not.toContain("Discard");
  });

  it("says when the keyboard cannot be reached, keeps the changes and offers Reconnect", () => {
    setLink({ lost: true, reconnect: () => {} });
    try {
      const html = renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "draft" }, ...drafted } });
      expect(html).toContain("not connected");
      expect(html).toContain("1 change kept for when it is back");
      expect(html).toContain("Reconnect");
      expect(html).not.toContain("Review &amp; send");
    } finally {
      setLink({ lost: false });
    }
  });

  it("while sending, counts the layer lights down, then says the keyboard is storing them", () => {
    speak("technical");
    const sending = (cells?: { left: number; total: number }) =>
      renderInWorkbench(<ConnectionChip />, { bundle: keyboard, state: { link: { mode: "draft", busy: { batchBusy: true, sendProgress: { step: 0, steps: 1, cells } } }, ...drafted } });
    expect(sending()).toContain("Sending 1 change…");
    expect(sending({ left: 120, total: 160 })).toContain(termFor("send.cellsLeft", "technical", { left: 120, total: 160 }));
    expect(sending({ left: 0, total: 160 })).toContain(termFor("send.storing", "technical", { total: 160 }));
  });
});
