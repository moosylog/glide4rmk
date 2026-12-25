// @vitest-environment happy-dom
// On a phone the bar keeps Undo and Save in view, and one ⋮ menu has the rest.

import { afterEach, describe, expect, it, vi } from "vitest";
import { key } from "../test/image";
import { mountWorkbench } from "../test/mount";
import { TopBar } from "./TopBar";

const Shell = () => <TopBar areas={[]} current="layout" onArea={() => {}} onKeymap={() => {}} />;

function onAPhone() {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) => ({ matches: query === "(max-width: 639px)", addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  );
}

const items = () => [...document.querySelectorAll("[role=menuitem]")].map((item) => item.querySelector("span")?.textContent);

afterEach(() => vi.restoreAllMocks());

describe("the top bar on a phone", () => {
  it("keeps Undo and Save in view and puts the rest in the ⋮ menu", async () => {
    onAPhone();
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    expect(page.button("Undo")).toBeTruthy();
    expect(page.page.querySelector('[title="More ways to save"]')).toBeNull();
    await page.run(() => page.bench.io.setKey(0, 0, 0, key("Z")));
    await page.click(page.button("More"));
    expect(items()[0]).toBe("What do you want to do?");
    expect(items()).toEqual(
      expect.arrayContaining(["Redo", "What do you want to do?", "Flows", "Settings", "Close file", "From a file…", "TOML (.toml)", "Print…"]),
    );
  });

  it("opens Settings from the menu", async () => {
    onAPhone();
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    await page.click(page.button("More"));
    await page.click([...document.querySelectorAll<HTMLElement>("[role=menuitem]")].find((item) => item.textContent === "Settings")!);
    expect(document.querySelector('aside[aria-label="Settings"]')).not.toBeNull();
  });

  it("puts a dot on ⋮ when Guard has a warning, and says it in the menu", async () => {
    onAPhone();
    const page = await mountWorkbench(<Shell />, { fixture: "plain", mode: "draft" });
    const dot = () => page.page.querySelector('[data-testid="phone-menu-dot"]');
    expect(dot()).toBeNull();
    await page.run(() => page.bench.io.setKey(0, 0, 0, "Transparent"));
    expect(dot()?.className).toContain("bg-warn");
    await page.click(page.button("More (Guard: 1 warning)"));
    expect(items()).toContain("Guard: 1 warning");
  });
});
