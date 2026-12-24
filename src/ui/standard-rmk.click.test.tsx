// @vitest-environment happy-dom
// The screens on a keyboard with standard RMK: what it lacks is left out, and
// what it has works without the fork's layer names.

import { afterEach, describe, expect, it, vi } from "vitest";
import { plain36Board } from "../session/mock/plain36";
import { standard42Board } from "../session/mock/standard42";
import { mountWorkbench, type Mounted } from "../test/mount";
import { speak, VOICES } from "../test/voices";
import { TimingFields } from "./behaviors/editor/TimingFields";
import { SwitchLayer } from "./keymap/SwitchLayer";
import { SidePanel } from "./sidepanel/SidePanel";

const texts = (page: Mounted) => [...page.page.querySelectorAll("button")].map((button) => button.textContent?.trim());
afterEach(() => vi.restoreAllMocks());

describe.each(VOICES)("standard RMK in the %s voice", (voice) => {
  it("lists its layers and no combos; a board on the fork keeps both", async () => {
    speak(voice);
    const standard = await mountWorkbench(<SidePanel />, { board: standard42Board, mode: "draft" });
    expect(texts(standard)).toContain("Layers");
    expect(texts(standard)).not.toContain("Combos");
    expect(texts(standard)).toContain("3Layer 3");
    const fork = await mountWorkbench(<SidePanel />, { board: plain36Board, mode: "draft" });
    expect(texts(fork)).toEqual(expect.arrayContaining(["Layers", "Combos"]));
  });

  it("lets a key switch to every layer, though none has a name", async () => {
    speak(voice);
    const picked = vi.fn();
    const page = await mountWorkbench(<SwitchLayer onPick={picked} disabled={false} />, { board: standard42Board, mode: "draft" });
    const layer = [...page.page.querySelectorAll("button")].filter((button) => /Layer \d/.test(button.textContent ?? ""));
    expect(layer).toHaveLength(4);
    await page.click(layer[2]);
    expect(picked).toHaveBeenCalledWith("LayerOn", 2);
  });

  it("offers the tap-hold timings it acts on, and not the fork's own", async () => {
    speak(voice);
    const fields = async (board: typeof plain36Board) => {
      const page = await mountWorkbench(<TimingFields value={{} as never} onChange={() => {}} />, { board, mode: "draft" });
      const shown = { switches: [...page.page.querySelectorAll("[data-timing]")].map((field) => field.getAttribute("data-timing")), modes: texts(page) };
      await page.unmount();
      return shown;
    };
    const standard = await fields(standard42Board);
    expect(standard.switches).toEqual(["unilateral_tap", "enable_flow_tap"]);
    expect(standard.modes).toContain("Permissive hold");
    expect(standard.modes).not.toContain("Tap unless interrupted");
    const fork = await fields(plain36Board);
    expect(fork.switches).toHaveLength(5);
    expect(fork.modes).toContain("Tap unless interrupted");
  });
});
