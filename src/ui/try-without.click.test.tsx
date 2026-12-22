// @vitest-environment happy-dom
// "Try without a keyboard" hands the shell a layout file that opens clean.

import { describe, expect, it, vi } from "vitest";
import { openOfflineDocument } from "../session/offline/document";
import { mountWorkbench } from "../test/mount";
import { checkLayout, layoutCheckInputOf } from "../workbench/layout-check";
import { ConnectScreen } from "./ConnectScreen";
import type { LayoutText } from "../config/url-import";

describe("Try without a keyboard", () => {
  it("opens an example Glove80 layout that Check finds nothing in", async () => {
    const onOpenFile = vi.fn();
    const page = await mountWorkbench(
      <ConnectScreen providers={[]} attempt={null} notice={null} offlineBusy={false} onConnect={() => {}} onOpenFile={onOpenFile} onNewFile={() => {}} />,
      { fixture: "plain", mode: "draft" },
    );
    await page.click(page.button("Try without a keyboard"));
    const [{ name, text }] = onOpenFile.mock.calls[0] as [LayoutText];
    expect(name).toBe("Example layout.toml");

    const opened = await mountWorkbench(<></>, { board: openOfflineDocument(text as string).session, mode: "draft" });
    expect(checkLayout(layoutCheckInputOf(opened.state(), opened.bench.bundle)).counts.total).toBe(0);
  });
});
