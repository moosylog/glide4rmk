import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { initSync } from "../../vendor/rynk-wasm/rynk_wasm";
import { BOARD_PROFILES } from "../../model/boards/profiles";
import type { MoErgoBoard } from "../../model/boards/transfer";
import { offlineBoard } from "../offline/board";
import { memorySession } from "./board";
import { profileBoard } from "./from-profile";

beforeAll(() => {
  initSync({ module: readFileSync("src/vendor/rynk-wasm/rynk_wasm_bg.wasm") });
});

const simulable = BOARD_PROFILES.filter((profile) => profile.build && profile.leds && profile.keyCenters);

it("has a simulated board for every profile that wires LEDs", () => {
  expect(simulable.map(({ id }) => id)).toEqual(BOARD_PROFILES.map(({ id }) => id));
});

describe.each(simulable.map((profile) => [profile.name, profile] as const))("the %s profile alone", (_name, profile) => {
  const spec = profileBoard(profile);
  const keyCount = Object.keys(profile.keyCenters!).length;

  it("places every key once and lights each with its own LED", () => {
    const keys = spec.layout.variants[0].keys;
    expect(keys).toHaveLength(keyCount);
    expect(new Set(keys.map(({ row, col }) => `${row},${col}`)).size).toBe(keyCount);
    const { leds, routes } = spec.topology;
    expect(leds.map(({ id }) => id)).toEqual([...leds.map(({ id }) => id)].sort((a, b) => a - b));
    expect(new Set(leds.map(({ id }) => id)).size).toBe(keyCount);
    for (const { key, id } of leds) expect(profile.leds!.byKey[`${key!.row},${key!.col}`]).toBe(id);
    // Each half's chain entries are numbered from 0, with no gaps.
    for (const half of [0, 1]) {
      const own = routes.filter(({ node }) => node === half).map(({ physical_index }) => physical_index).sort((a, b) => a - b);
      expect(own).toEqual(Array.from({ length: own.length }, (_, index) => index));
    }
  });

  it("keeps what its RMK build keeps, and binds nothing", () => {
    const { build, matrix } = profile;
    expect(spec.capabilities).toMatchObject({
      num_rows: matrix.rows,
      num_cols: matrix.cols,
      num_layers: build!.layers,
      num_ble_profiles: build!.bleProfiles,
      max_morses: build!.morses,
    });
    expect(spec.defaultLayers).toHaveLength(build!.layers);
    expect(spec.defaultLayers[0].every((action) => action === "No")).toBe(true);
    expect(spec.sceneCapacity).toBe(build!.sceneCells);
    expect(spec.sceneEffectCapacity).toBe(build!.sceneEffects);
    expect(spec.pointingConfig?.devices.slice(0, profile.enrichment.pointingDevices?.length ?? 0).map(({ device_id }) => device_id)).toEqual(
      (profile.enrichment.pointingDevices ?? []).map(({ id }) => id),
    );
    expect(spec.lightingControls?.wake_layers).toBe(profile.magicLayer ? 1 << profile.magicLayer.layer : 0);
  });

  it("opens as a session that reads its keys back", async () => {
    const session = memorySession(spec, "mock");
    const caps = await session.device.capabilities();
    expect(caps).toMatchObject({ num_rows: profile.matrix.rows, num_layers: profile.build!.layers });
    await session.close();
  });

  it("opens as a new layout, with the layers in use and the slots the build keeps", () => {
    const board = offlineBoard(profile.id as MoErgoBoard);
    expect(board.defaultLayers).toHaveLength(profile.build!.layers);
    expect(board.defaultLayers[0]).toHaveLength(profile.matrix.rows * profile.matrix.cols);
    expect(board.layout.variants[0].keys).toHaveLength(keyCount);
  });
});
