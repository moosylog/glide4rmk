// @vitest-environment happy-dom
// "What do you want to do?" (todo 24): typed intents open what does them, one
// click away: a touchpad's window, a Flow in the Flows window, a Layout
// properties tab, a screen; nothing for what the keyboard cannot do.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { FlowsWindow } from "../flows/FlowsWindow";
import { useFlowsOpen } from "../flows/store";
import { KeymapCenter } from "../keymap/KeymapCenter";
import { LayoutProperties } from "../properties/LayoutProperties";
import { usePropertiesTab } from "../properties/store";
import type { SectionId } from "../areas";
import { WhatYouWantButton } from "./WhatYouWantButton";

const SECTIONS: SectionId[] = ["keymap", "combos", "morse", "macros", "forks", "profiles", "transforms", "usage"];

function FlowsWhenOpen() {
  return useFlowsOpen() ? <FlowsWindow /> : null;
}

function PropertiesWhenOpen() {
  return usePropertiesTab() ? <LayoutProperties /> : null;
}

const screen = (
  <>
    <WhatYouWantButton sections={SECTIONS} />
    <KeymapCenter />
    <FlowsWhenOpen />
    <PropertiesWhenOpen />
  </>
);

const row = (page: Mounted, id: string) => page.page.querySelector(`[data-testid="want-${id}"]`);

/** Opens the window and types `text` into its search. */
async function ask(page: Mounted, text: string) {
  if (!page.page.querySelector('[data-testid="want-search"]')) await page.click(page.page.querySelector('[data-testid="want-open"]')!);
  await page.until(() => page.page.querySelector('[data-testid="want-search"]') !== null, "the search box");
  const search = page.page.querySelector<HTMLInputElement>('[data-testid="want-search"]')!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(search, text);
  await page.run(() => search.dispatchEvent(new Event("input", { bubbles: true })));
}

describe("What do you want to do?", () => {
  it("opens a touchpad's window from “make the touchpad scroll”", async () => {
    const page = await mountWorkbench(screen, { fixture: "go60-magic", mode: "draft" });
    await ask(page, "make the touchpad scroll");
    await page.until(() => page.page.querySelector('[data-testid^="want-touchpad:"]') !== null, "a touchpad");
    await page.click(page.page.querySelector('[data-testid^="want-touchpad:"]')!);
    expect(page.page.querySelector('[data-testid="want-search"]')).toBeNull();
    expect(page.page.querySelector('[data-testid="touchpad-window"]')).not.toBeNull();
    expect(page.state().mode).toBe("keymap");
  });

  it("opens the home-row mods Flow, and a screen, by what the person wants", async () => {
    const page = await mountWorkbench(screen, { board: glove80Board, mode: "draft" });
    await ask(page, "home row mods");
    await page.until(() => row(page, "flow:hrm_create") !== null, "the home-row mods Flow");
    await page.click(row(page, "flow:hrm_create")!);
    await page.until(() => page.page.querySelector('[data-testid="flow-apply"]') !== null, "the Flow's page");
    expect(page.page.textContent).toContain("Home-row mods");

    await ask(page, "keys pressed together");
    await page.click(row(page, "combos")!);
    expect(page.state().mode).toBe("combos");
  });

  it("opens Layout properties' lights from “change the lights”", async () => {
    const page = await mountWorkbench(screen, { board: glove80Board, mode: "draft" });
    await ask(page, "change the lights");
    await page.until(() => row(page, "lights") !== null, "the lights");
    await page.click(row(page, "lights")!);
    await page.until(() => page.page.querySelector('[role="dialog"][aria-label="Layout properties"]') !== null, "Layout properties");
  });

  it("offers nothing for what the keyboard cannot do", async () => {
    const page = await mountWorkbench(screen, { fixture: "plain", board: { lighting: false, pointing: false }, mode: "draft" });
    await ask(page, "make the touchpad scroll");
    await page.until(() => page.page.querySelector('[data-testid="want-nothing"]') !== null, "nothing found");
    await ask(page, "change the lights");
    expect(row(page, "lights")).toBeNull();
  });
});
