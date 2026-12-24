// @vitest-environment happy-dom
// The Properties window: its two groups, and Esc held off while something that
// must not be interrupted is under way.

import { act } from "react";
import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench } from "../../test/mount";
import { LayoutProperties } from "./LayoutProperties";
import { openProperties, useHoldOpen, usePropertiesTab } from "./store";

function Probe({ busy }: { busy: boolean }) {
  useHoldOpen(busy);
  return <span data-open={usePropertiesTab() ?? "closed"} />;
}

const escape = () => act(async () => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));

describe("Properties window", () => {
  it("groups its tabs, and stays open on Esc while something is under way", async () => {
    const page = await mountWorkbench(
      <>
        <LayoutProperties />
        <Probe busy />
      </>,
      { board: glove80Board, mode: "draft" },
    );
    await act(async () => openProperties("room"));
    const groups = [...document.querySelectorAll('[role="group"]')].map((group) => group.getAttribute("aria-label"));
    expect(groups).toEqual(["Layout", "Keyboard"]);
    await escape();
    expect(page.page.querySelector("[data-open]")?.getAttribute("data-open")).toBe("room");
  });

  it("closes on Esc otherwise", async () => {
    const page = await mountWorkbench(
      <>
        <LayoutProperties />
        <Probe busy={false} />
      </>,
      { board: glove80Board, mode: "draft" },
    );
    await act(async () => openProperties("details"));
    await escape();
    await page.until(() => page.page.querySelector("[data-open]")?.getAttribute("data-open") === "closed", "closed");
  });
});
