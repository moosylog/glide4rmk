// The browser's effect frames against the firmware's: the golden frames come
// from rmk-palettefx's own `PaletteFxSource` and RMK's `TopologyLayout`, run
// natively (scripts/effect-golden.sh), and the WebAssembly built from the
// flake's pin must give the same bytes.

import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import golden from "../test/fixtures/effect-frames.json";
import { initSync } from "../vendor/effects-wasm/effect_frames";
import { effectKind } from "../model/lighting/effect-kinds";
import { loadEffectEngine, type EffectEngine } from "./effect-frames";

interface Case {
  name: string;
  effect: number;
  overlay: number;
  palette: number;
  value: number;
  speed: number;
  /** [effect, setting, value] */
  params: number[][];
  /** [ms, LED] */
  hits: number[][];
  /** [ms, effect, overlay] */
  switch?: number[];
  program?: number[];
  /** One frame per 400 ms, "rrggbb" per LED. */
  frames: string[];
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

let engine: EffectEngine;
beforeAll(async () => {
  initSync({ module: readFileSync("src/vendor/effects-wasm/effect_frames_bg.wasm") });
  engine = await loadEffectEngine();
});

function frames(c: Case): string[] {
  const board = engine.board(Int32Array.from(golden.positions), c.effect, c.overlay);
  if (c.program) expect(board.set_program(Uint8Array.from(c.program))).toBe(true);
  for (const [effect, index, value] of c.params) expect(board.set_param(effect, index, value)).toBe(true);
  const out: string[] = [];
  for (let at = 0; at <= 1600; at += 40) {
    for (const [time, led] of c.hits) if (time === at) board.hit(led);
    if (c.switch?.[0] === at) board.select(c.switch[1], c.switch[2]);
    const frame = board.frame(at, c.palette, c.value, c.speed);
    if (at > 0 && at % 400 === 0) out.push(hex(frame));
  }
  board.free();
  return out;
}

describe("effect frames", () => {
  it.each(golden.cases as Case[])("match the firmware: $name", (c) => {
    expect(frames(c)).toEqual(c.frames);
  });

  it("knows the kind of every effect the firmware has", () => {
    expect(engine.effects.filter((name) => effectKind(name) === "other" && name !== "Custom")).toEqual([]);
    expect(engine.palettes).toHaveLength(16);
  });

  it("refuses bytes that are not a program", () => {
    const board = engine.board(Int32Array.from(golden.positions), 12, -1);
    expect(board.set_program(Uint8Array.from([1, 2, 3]))).toBe(false);
    board.free();
  });
});
