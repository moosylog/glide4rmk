import { withTestWorkbench } from "../test/harness";
import { describe, expect, it, vi } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import type { RynkSession } from "../session/types";
import { type WorkbenchIo } from "./io";
import type { WorkbenchState } from "./state";
import { draftOf } from "./draft/base";
import { mutableLighting } from "../sync";
import { busyOf } from "../model/busy-state";
import { extensionLayersOf, extensionOf, lightingStateOf } from "./wanted";

/** A simulated Glove80, in Live or Draft. */
async function withBoard(draft: boolean, check: (session: RynkSession, io: WorkbenchIo, state: () => WorkbenchState) => Promise<void>) {
  await withTestWorkbench(glove80Board, { mode: draft ? "draft" : "live" }, ({ session, io, state }) => check(session, io, state));
}

const lights = (state: WorkbenchState) => mutableLighting(state.reports.lighting.state!);

describe("lighting in Draft (ADR 0103)", () => {
  it("waits in the draft: nothing is written, also not by Undo and Redo", async () => {
    await withBoard(true, async (session, io, state) => {
      const writes = [vi.spyOn(session.lighting, "setState"), vi.spyOn(session.lighting, "setExtensionState"), vi.spyOn(session.lighting, "setExtensionLayers")];
      const before = lightingStateOf(state())!.output_brightness;
      const next = before === 7 ? 8 : 7;
      await io.setLightingState({ ...lights(state()), output_brightness: next });
      const extension = extensionOf(state())!.state;
      await io.setExtensionState({ ...extension, speed: extension.speed === 33 ? 34 : 33 }, [], extensionLayersOf(state())?.overlay);
      await io.travel("undo");
      await io.travel("redo");
      await io.realtimeSettled();
      for (const write of writes) expect(write).not.toHaveBeenCalled();
      expect(lightingStateOf(state())?.output_brightness).toBe(next);
      expect(draftOf(state()).changes.map(({ item }) => item.kind).sort()).toEqual(["extension", "lightingState"]);
      await io.travel("undo");
      await io.travel("undo");
      expect(draftOf(state()).changes).toEqual([]);
    });
  });

  it("Send writes what waits", async () => {
    await withBoard(true, async (session, io, state) => {
      await io.setLightingState({ ...lights(state()), output_brightness: 42 });
      expect(await io.applyBatch()).toMatchObject({ ok: true });
      expect((await session.lighting.state()).output_brightness).toBe(42);
      expect(draftOf(state()).changes).toEqual([]);
    });
  });
});

describe("lighting in Live (ADR 0103)", () => {
  it("brightness reaches the keyboard at once, as one Undo step", async () => {
    await withBoard(false, async (session, io, state) => {
      await io.setLightingState({ ...lights(state()), output_brightness: 42 });
      expect(lightingStateOf(state())?.output_brightness).toBe(42);
      await io.realtimeSettled();
      expect((await session.lighting.state()).output_brightness).toBe(42);
      expect(draftOf(state()).changes).toEqual([]);
      expect(state().history.past).toHaveLength(1);
    });
  });

  it("quick picks write the latest value, not every one", async () => {
    await withBoard(false, async (session, io, state) => {
      const write = vi.spyOn(session.lighting, "setState");
      for (const value of [10, 20, 30, 40, 50]) io.setLightingState({ ...lights(state()), output_brightness: value });
      await io.realtimeSettled();
      expect((await session.lighting.state()).output_brightness).toBe(50);
      expect(write.mock.calls.length).toBeLessThanOrEqual(2);
    });
  });

  it("a failed write puts the controls back as the keyboard holds them", async () => {
    await withBoard(false, async (session, io, state) => {
      const before = lightingStateOf(state())!.output_brightness;
      vi.spyOn(session.lighting, "setState").mockRejectedValueOnce(new Error("busy"));
      io.setLightingState({ ...lights(state()), output_brightness: before === 3 ? 4 : 3 });
      await io.realtimeSettled();
      expect(busyOf(state()).lightingError).toBe("busy");
      expect(lightingStateOf(state())?.output_brightness).toBe(before);
      expect(draftOf(state()).changes).toEqual([]);
    });
  });

  it("an effect's speed goes at once too", async () => {
    await withBoard(false, async (session, io, state) => {
      const extension = extensionOf(state())!.state;
      for (const speed of [11, 22, 33]) io.setExtensionState({ ...extension, speed }, [], extensionLayersOf(state())?.overlay);
      await io.realtimeSettled();
      expect((await session.lighting.extension()).state.speed).toBe(33);
      expect(draftOf(state()).changes).toEqual([]);
    });
  });
});
