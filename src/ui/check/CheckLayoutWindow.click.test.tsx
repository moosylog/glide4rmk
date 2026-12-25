// @vitest-environment happy-dom
// Guard window interaction tests: opening from the top bar,
// checking a clean layout and its saved file, seeing findings update with edits,
// filtering by severity, and clicking jump buttons to navigate to a key, layer,
// combo, or behavior editor.

import { describe, expect, it } from "vitest";
import type { ComboDefinition, KeyAction, Morse } from "../../model/action-types";
import { emptyMorseProfile } from "../../model/slots";
import { mountWorkbench } from "../../test/mount";
import { useBehaviorEditor } from "../behaviors/editor/store";
import { MessageHost } from "../shared/messages/MessageHost";
import { TopBar } from "../TopBar";
import { CheckLayoutWindow } from "./CheckLayoutWindow";
import { openCheckLayout, useCheckLayoutOpen } from "./store";

function Harness() {
  const open = useCheckLayoutOpen();
  const editor = useBehaviorEditor();
  return (
    <>
      <TopBar areas={[]} current="layout" onArea={() => {}} onKeymap={() => {}} />
      {open && <CheckLayoutWindow />}
      {editor && <div data-testid="opened-editor">{`${editor.kind}:${editor.focus}`}</div>}
      <MessageHost />
    </>
  );
}

describe("the Guard window", () => {
  it("opens from the top bar, reports a clean Glove80 layout, and verifies saved file round-trip", async () => {
    const page = await mountWorkbench(<Harness />, { fixture: "plain", mode: "draft" });

    expect(page.page.querySelector('[data-testid="check-layout-count"]')).toBeNull();
    await page.click(page.page.querySelector('[data-testid="check-layout-open"]')!);

    expect(page.shows("GLIDE4RMK Guard")).toBe(true);
    expect(page.shows("Everything looks good: no problems found.")).toBe(true);

    await page.click(page.button("Check file save"));
    await page.until(() => page.shows("reads back cleanly"), "file check passes");
    expect(page.shows("Saved TOML file reads back cleanly.")).toBe(true);

    await page.key("Escape");
    expect(page.page.querySelector('[role="dialog"]')).toBeNull();
  });

  it("navigates to keys, unreachable layers, combos, and unused behaviors on click", async () => {
    const page = await mountWorkbench(<Harness />, { fixture: "plain", mode: "draft" });

    // Create 4 distinct findings via real io edits:
    // 1) Transparent key on Base (0, 0)
    await page.run(async () => {
      expect(await page.bench.io.writeKeys([{ layer: 0, row: 0, col: 0, action: "Transparent" as KeyAction }])).toMatchObject({ ok: true });
    });
    // 2) Cut off Upper (layer 2) by clearing MO(2) at row 3, col 7 on Base and approving Guard
    const cutUpper = page.bench.io.writeKeys([{ layer: 0, row: 3, col: 7, action: "No" }]);
    await page.until(() => page.shows("This cuts off Upper"), "Guard confirmation dialog");
    await page.click(page.button("Approve"));
    expect(await cutUpper).toMatchObject({ ok: true });
    // 3) An incomplete combo (only 1 trigger key)
    const oneKeyCombo: ComboDefinition = {
      Positions: { positions: [{ row: 0, col: 0 }], output: { Single: { Key: { Hid: "X" } } }, layers: 0xffffffff },
    };
    await page.run(async () => {
      expect(await page.bench.io.setSlot("combos", 0, oneKeyCombo)).toMatchObject({ ok: true });
    });
    // 4) An unused morse slot
    const unusedMorse: Morse = {
      profile: emptyMorseProfile(),
      actions: [[2, { Key: { Hid: "Q" } }]],
    };
    await page.run(async () => {
      expect(await page.bench.io.setSlot("morse", 0, unusedMorse)).toMatchObject({ ok: true });
    });

    // The top bar names the worst level only: nothing is broken, and the unused morse is a cleanup tip.
    const button = page.page.querySelector('[data-testid="check-layout-open"]')!;
    expect(button.getAttribute("data-level")).toBe("warning");
    expect(button.getAttribute("aria-label")).toBe("GLIDE4RMK Guard: 3 warnings");

    // 1. Jump to key
    await page.click(page.page.querySelector('[data-testid="check-layout-open"]')!);
    const keyRow = page.page.querySelector('[data-finding="transparent-on-default:0:0:0"]')!;
    expect(keyRow).not.toBeNull();
    await page.click(keyRow.querySelector("button")!);
    expect(page.page.querySelector('[role="dialog"]')).toBeNull();
    expect(page.state().view.mode).toBe("keymap");
    expect(page.state().view.uiLayer).toBe(0);
    expect(page.state().view.selection).toEqual({ type: "key", row: 0, col: 0 });

    // 2. Jump to unreachable layer
    await page.run(() => openCheckLayout());
    const layerRow = page.page.querySelector('[data-finding="unreachable-layer:2"]')!;
    expect(layerRow).not.toBeNull();
    await page.click(layerRow.querySelector("button")!);
    expect(page.page.querySelector('[role="dialog"]')).toBeNull();
    expect(page.state().view.mode).toBe("keymap");
    expect(page.state().view.uiLayer).toBe(2);

    // 3. Jump to combo
    await page.run(() => openCheckLayout());
    const comboRow = page.page.querySelector('[data-finding="combo-incomplete:0:keys"]')!;
    expect(comboRow).not.toBeNull();
    await page.click(comboRow.querySelector("button")!);
    expect(page.page.querySelector('[role="dialog"]')).toBeNull();
    expect(page.state().view.mode).toBe("keymap");
    expect(page.state().view.selection).toEqual({ type: "combo", index: 0 });

    // 4. Filter to Cleanup, then jump to unused behavior editor
    await page.run(() => openCheckLayout());
    await page.click(page.button(/Cleanup \(1\)/));
    expect(page.page.querySelector('[data-finding="unreachable-layer:2"]')).toBeNull();
    const morseRow = page.page.querySelector('[data-finding="unused-behavior:morse:0"]')!;
    expect(morseRow).not.toBeNull();
    await page.click(morseRow.querySelector("button")!);
    expect(page.page.querySelector('[role="dialog"]')).toBeNull();
    expect(page.page.querySelector('[data-testid="opened-editor"]')?.textContent).toBe("morse:0");
  });
});

describe("the Guard window's fixes and hidden notes", () => {
  it("fixes what needs no guessing as one Undo step, and lists what it did", async () => {
    const page = await mountWorkbench(<Harness />, { fixture: "plain", mode: "draft" });
    const twin: ComboDefinition = {
      Positions: { positions: [{ row: 0, col: 0 }, { row: 0, col: 1 }], output: { Single: { Key: { Hid: "X" } } }, layers: 0xffffffff },
    };
    await page.run(async () => {
      expect(await page.bench.io.setSlot("combos", 0, twin)).toMatchObject({ ok: true });
      expect(await page.bench.io.setSlot("combos", 1, twin)).toMatchObject({ ok: true });
    });
    await page.run(() => openCheckLayout());
    await page.click(page.button("Fix automatically (1)"));
    await page.until(() => page.shows("Fixed 1 problem. You can undo this."), "the fix log");
    expect(page.state().want.combos[1]).not.toEqual(twin);
    expect(page.state().want.combos[0]).toEqual(twin);
    await page.run(() => page.bench.io.travel("undo"));
    expect(page.state().want.combos[1]).toEqual(twin);
  });

  it("hides a note asked not to warn about, until what it is about changes", async () => {
    const page = await mountWorkbench(<Harness />, { fixture: "plain", mode: "draft" });
    const note = () => page.page.querySelector('[data-finding="combo-incomplete:0:keys"]');
    const oneKey = (code: string) =>
      page.run(async () => {
        const combo: ComboDefinition = { Positions: { positions: [{ row: 0, col: 0 }], output: { Single: { Key: { Hid: code as "X" } } }, layers: 0xffffffff } };
        expect(await page.bench.io.setSlot("combos", 0, combo)).toMatchObject({ ok: true });
      });
    await oneKey("X");
    await page.run(() => openCheckLayout());
    await page.click(page.button("Don't warn me about this"));
    expect(note()).toBeNull();
    expect(page.shows("Hidden notes: 1")).toBe(true);
    expect(page.page.querySelector('[data-testid="check-layout-count"]')).toBeNull();
    await page.click(page.button("Show them again"));
    expect(note()).not.toBeNull();
    await page.click(page.button("Don't warn me about this"));
    await oneKey("Y");
    expect(note()).not.toBeNull();
  });
});
