// @vitest-environment happy-dom
// The Lights panel's effects after RGB Studio's Run: the panel says the effect from
// RGB Studio runs, or waits for Send in the draft, and points back to Studio;
// and a pick is stored at once: in Live on the keyboard, in Draft for Send.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { memorySession } from "../../session/mock/board";
import { mountWorkbench } from "../../test/mount";
import { compileStudioProgram } from "../../model/lighting/program-compile";
import { defaultParams, parseStudioEffect, STARTER_EFFECT } from "../../model/lighting/studio";
import { extensionLayersOf, lightingStateOf } from "../../workbench/wanted";
import { termFor } from "../shared/terms";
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

describe("the background on Effects", () => {
  it("is turned on by its box alone, on the keyboard", async () => {
    const page = await mountWorkbench(<LightsEffects />, { board: memorySession(glove80Board, "mock"), mode: "live" });
    const box = page.page.querySelector<HTMLInputElement>('[data-background] input[type="checkbox"]')!;
    const was = box.checked;
    await page.click(box);
    await page.until(() => lightingStateOf(page.state())?.background.enabled === !was, "the background changed");
    expect((await page.bench.session.lighting.state()).background.enabled).toBe(!was);
  });
});

describe("the effect cards", () => {
  it("play with the palette and speed just picked, in Draft before anything is sent", async () => {
    const page = await mountWorkbench(<LightsEffects />, { board: glove80Board, mode: "draft" });
    const card = () => page.page.querySelector<HTMLElement>("[data-effect-preview]")!.dataset;
    const before = { ...card() };
    const select = page.page.querySelector("select")!;
    const other = [...select.options].find((option) => option.textContent !== before.palette)!;
    await page.run(async () => {
      select.value = other.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(card().palette).toBe(other.textContent);
    expect(card().palette).not.toBe(before.palette);
  });
});

describe("an effect with a color of its own", () => {
  it("shows that setting once, as Color under the effect's name", async () => {
    const page = await mountWorkbench(<LightsEffects />, { board: glove80Board, mode: "draft" });
    // The simulated board starts on Rain, which has a "Rain hue".
    await page.until(() => page.shows("Rain only"), "the effect's settings");
    const names = [...page.page.querySelector("[data-effect-controls]")!.querySelectorAll("label > span:first-child")].map((label) => label.textContent);
    expect(names.filter((name) => name === "Color")).toHaveLength(1);
    expect(names).not.toContain("Rain hue");
    expect(page.page.querySelector<HTMLDetailsElement>("[data-more-settings]")!.open).toBe(false);
  });
});

describe("the second effect", () => {
  it.each(["live", "draft"] as const)("is picked and set to None again, in %s", async (mode) => {
    const page = await mountWorkbench(<LightsEffects />, { board: memorySession(glove80Board, "mock"), mode });
    const slot = () => page.page.querySelector<HTMLElement>("[data-second-effect]")!;
    const card = (name: string) => [...slot().querySelectorAll("button")].find((each) => each.textContent === name)!;
    const picked = () => extensionLayersOf(page.state())?.overlay;
    await page.click([...slot().querySelectorAll("button")].find((each) => each.textContent !== "None")!);
    await page.until(() => picked() !== undefined, "a second effect");
    await page.click(card("None"));
    await page.until(() => picked() === undefined, "no second effect");
    if (mode !== "live") return;
    // The keyboard answers after the screen: ask it until it has the change.
    const onBoard = async () => (await page.bench.session.lighting.extensionLayers()).overlay;
    for (let tries = 0; tries < 250 && (await onBoard()) !== undefined; tries++) await page.wait(20);
    expect(await onBoard()).toBeUndefined();
  });
});

describe("switching an effect off", () => {
  async function open() {
    const page = await mountWorkbench(<LightsEffects />, { board: memorySession(glove80Board, "mock"), mode: "draft" });
    const slot = (second: boolean) => [...page.page.querySelectorAll<HTMLButtonElement>("button[aria-pressed]")].filter((card) => !!card.closest("[data-second-effect]") === second);
    const card = (name: string, second = false) => slot(second).find((each) => each.textContent?.startsWith(name))!;
    const chosen = (second = false) => slot(second).filter((each) => each.getAttribute("aria-pressed") === "true").map((each) => each.textContent);
    return { page, card, chosen };
  }

  it("is a second click on its card, or None, for either one; a pick switches on again", async () => {
    const { page, card, chosen } = await open();
    await page.click(card("Flow"));
    await page.click(card("Vortex", true));
    await page.click(card("Vortex", true));
    expect(chosen(true)).toEqual(["None"]);
    await page.click(card("Flow"));
    expect(chosen()).toEqual(["None"]);
    expect(page.state().want.extension?.value).toBe(0);
    await page.click(card("Gradient"));
    expect(chosen()).toEqual(["Gradient"]);
    expect(page.state().want.extension?.value).toBeGreaterThan(0);
  });

  it("switches the effects on from a second effect's card", async () => {
    const { page, card } = await open();
    await page.click(page.page.querySelector('[role="switch"]')!);
    expect(page.state().want.extension?.value).toBe(0);
    await page.click(card("Vortex", true));
    expect(page.state().want.extension?.value).toBeGreaterThan(0);
    expect(extensionLayersOf(page.state())?.overlay).toBe(glove80Board.extensionEffects!.effects.indexOf("Vortex"));
  });

  it("has the second effect's own settings with its cards, its hue as Color", async () => {
    const { page, card } = await open();
    await page.click(card("Flow"));
    await page.click(card("Rain", true));
    const own = () => page.page.querySelector("[data-second-effect] fieldset");
    await page.until(() => own() !== null, "the second effect's settings");
    const names = [...own()!.querySelectorAll("label > span:first-child")].map((label) => label.textContent);
    expect(own()!.textContent).toContain("Rain only");
    expect(names).toContain("Color");
    expect(names).not.toContain("Rain hue");
  });

  it("moves the second effect down when the first gets None", async () => {
    const { page, card, chosen } = await open();
    await page.click(card("Flow"));
    await page.click(card("Vortex", true));
    await page.click(card("None"));
    expect(chosen()).toEqual(["Vortex"]);
    expect(chosen(true)).toEqual(["None"]);
  });
});
