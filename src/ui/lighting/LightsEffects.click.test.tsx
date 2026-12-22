// @vitest-environment happy-dom
// The Lights panel's effects after RGB Studio's Run: the panel says the effect from
// RGB Studio runs, or waits for Send in the draft, and points back to Studio;
// and the background, under Advanced, applies from there.

import { act } from "react";
import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { memorySession } from "../../session/mock/board";
import { mountWorkbench } from "../../test/mount";
import { compileStudioProgram } from "../../model/lighting/program-compile";
import { defaultParams, parseStudioEffect, STARTER_EFFECT } from "../../model/lighting/studio";
import { lightingStateOf } from "../../workbench/wanted";
import { termFor } from "../terms";
import { LightsEffects } from "../../test/lights";
import { usePropertiesTab } from "../properties/store";

const CUSTOM = glove80Board.extensionEffects!.effects.indexOf("Custom");

function program(): number[] {
  const effect = parseStudioEffect(STARTER_EFFECT);
  if ("error" in effect) throw new Error(effect.error);
  const compiled = compileStudioProgram(effect, defaultParams(effect), { loopMs: 0 });
  if ("error" in compiled) throw new Error(compiled.error);
  return [...compiled.bytes];
}

let tab: string | null = null;
function TabProbe() {
  tab = usePropertiesTab();
  return null;
}

describe("the effects after RGB Studio's Run", () => {
  it.each(["live", "draft"] as const)("says what runs, in %s, and opens Studio from it", async (mode) => {
    const page = await mountWorkbench(
      <>
        <LightsEffects />
        <TabProbe />
      </>,
      { board: memorySession(glove80Board, "mock"), mode },
    );
    const bytes = program();
    await page.run(() => page.bench.io.apply("run_effect_program", { program: bytes, effect: CUSTOM }));
    const said = termFor(mode === "live" ? "rgb.studioRuns" : "rgb.studioWaits", "technical", { bytes: bytes.length });
    await page.until(() => page.shows(said), "the Studio line");
    await page.click(page.button(termFor("rgb.openStudio", "technical")));
    expect(tab).toBe("studio");
  });
});

describe("the background under Advanced", () => {
  it("is turned on and applied from the tab, on the keyboard", async () => {
    const page = await mountWorkbench(<LightsEffects />, { board: memorySession(glove80Board, "mock"), mode: "live" });
    const box = page.page.querySelector<HTMLInputElement>('[data-background] input[type="checkbox"]')!;
    const was = box.checked;
    await page.click(box);
    const apply = [...page.page.querySelectorAll("[data-background] button")].find((button) => button.textContent?.trim() === termFor("apply.keyboard", "technical"))!;
    await page.click(apply);
    await page.until(() => lightingStateOf(page.state())?.background.enabled === !was, "the background changed");
    expect((await page.bench.session.lighting.state()).background.enabled).toBe(!was);
  });
});

describe("the effect cards", () => {
  it("play with the palette and speed picked, before anything is stored", async () => {
    const page = await mountWorkbench(<LightsEffects />, { board: glove80Board, mode: "draft" });
    const card = () => page.page.querySelector<HTMLElement>("[data-effect-preview]")!.dataset;
    const before = { ...card() };
    const select = page.page.querySelector("select")!;
    const other = [...select.options].find((option) => option.textContent !== before.palette)!;
    act(() => {
      select.value = other.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(card().palette).toBe(other.textContent);
    expect(card().palette).not.toBe(before.palette);
  });
});
