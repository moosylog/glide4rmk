// @vitest-environment happy-dom
// The canvas lights a key as the keyboard does: a blink and a breathe change
// colour as the clock runs, a steady light does not, and a timing being typed
// shows before it is stored.

import { afterEach, describe, expect, it, vi } from "vitest";
import { glove80Board } from "../../session/mock/glove80";
import { memorySession } from "../../session/mock/board";
import { mountWorkbench, type Mounted } from "../../test/mount";
import { buildEffect, DEFAULT_TIMING, type EffectKind } from "../../model/lighting/effect";
import { lightsShown } from "../../workbench/lights-shown";
import type { LightsTab } from "../../workbench/properties-tabs";
import { useLightView } from "../keymap/lightView";
import { useWorkbench } from "../state";
import { LightsKeyTab } from "./LightsKeyTab";
import { useBoardLights } from "./useBoardLights";

const RED = { r: 255, g: 0, b: 0 };

function Board({ tab }: { tab: LightsTab }) {
  const { state } = useWorkbench();
  const { unapplied } = useLightView();
  const { colors } = useBoardLights(lightsShown(state, { layer: 0, tab, unapplied }));
  return <output data-tab={tab}>{[30, 31, 32].map((led) => colors.get(led)?.r ?? "-").join(" ")}</output>;
}

/** Each key's red channel, every 50 ms over two seconds. */
async function watch(page: Mounted, tab: LightsTab) {
  const seen = [new Set<string>(), new Set<string>(), new Set<string>()];
  for (let at = 0; at < 2000; at += 50) {
    await page.wait(50);
    page.page.querySelector(`[data-tab="${tab}"]`)!.textContent!.split(" ").forEach((red, key) => seen[key].add(red));
  }
  return seen.map((each) => each.size);
}

const fakeClock = () => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"] });
afterEach(() => vi.useRealTimers());

describe("the lights on the canvas", () => {
  it.each(["key", "status"] as const)("blinks and breathes on the %s tab, and holds a steady light", async (tab) => {
    fakeClock();
    const page = await mountWorkbench(<Board tab={tab} />, { board: memorySession({ ...glove80Board, seedScenes: [] }, "mock"), mode: "draft" });
    for (const [led, kind] of [[30, "Blink"], [31, "Breathe"], [32, "Solid"]] as Array<[number, EffectKind]>) {
      const light =
        tab === "key"
          ? ({ kind: "color", color: RED, effect: kind, timing: DEFAULT_TIMING } as const)
          : ({ kind: "lock", lock: "caps_lock", on: RED, off: null } as const);
      await page.run(() => page.bench.io.apply("set_key_light", { layer: 0, leds: [led], light }));
    }
    if (tab === "status") {
      const kinds: Record<number, EffectKind> = { 30: "Blink", 31: "Breathe" };
      await page.run(() =>
        page.bench.io.setRules(
          page.state().want.runtimeConditionalScenes.map((rule) => ({
            ...rule,
            cell: { ...rule.cell, effect: buildEffect(kinds[rule.cell.led_id] ?? "Solid", RED, DEFAULT_TIMING) },
          })),
        ),
      );
    }
    const [blink, breathe, steady] = await watch(page, tab);
    expect(blink).toBe(2);
    expect(breathe).toBeGreaterThan(4);
    expect(steady).toBe(1);
  });

  it("shows a typed period before it is stored", async () => {
    fakeClock();
    const page = await mountWorkbench(
      <>
        <Board tab="key" />
        <LightsKeyTab ledId={30} />
      </>,
      { board: memorySession({ ...glove80Board, seedScenes: [] }, "mock"), mode: "draft" },
    );
    await page.dispatch({ type: "show", layer: 0 });
    const light = { kind: "color", color: RED, effect: "Blink", timing: { ...DEFAULT_TIMING, periodMs: 100_000 } } as const;
    await page.run(() => page.bench.io.apply("set_key_light", { layer: 0, leds: [30], light }));
    expect((await watch(page, "key"))[0]).toBe(1);
    const period = page.page.querySelector<HTMLInputElement>('input[type="number"]')!;
    await page.run(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(period, "200");
      period.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const stored = () => page.state().want.scenes.find((cell) => cell.led_id === 30)!.effect;
    expect(stored()).toMatchObject({ Blink: { period_ms: 100_000 } });
    await page.wait(120);
    const read = () => page.page.querySelector('[data-tab="key"]')!.textContent!.split(" ")[0];
    const seen = new Set<string>();
    for (let at = 0; at < 500; at += 50) {
      await page.wait(50);
      seen.add(read());
    }
    expect(seen.size).toBe(2);
    expect(stored()).toMatchObject({ Blink: { period_ms: 100_000 } });
  });
});
