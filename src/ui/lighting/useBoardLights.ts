// The colour of every LED, frame by frame, for the board's Lights view: the
// effects from the firmware's own effect code, everything else stacked over
// them by `lightColors`. Effects are matched to the keyboard's by name. It
// ticks only while something moves.

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Effects } from "../../config/effect-frames";
import { lightColors } from "../../model/lighting/compositor";
import { ledPositions } from "../../model/lighting/led-positions";
import type { LightingRgb8 } from "../../model/lighting-types";
import type { LightsShown } from "../../workbench/lights-shown";
import { useWorkbench } from "../state";
import { useEffectEngine } from "./useEffectEngine";

/** About 25 frames a second. */
export const FRAME_MS = 40;

/** The lighting clock: whole milliseconds, as the effect code takes them. */
export const lightClock = () => Math.floor(performance.now()) % 2 ** 32;

export function useBoardLights(shown: LightsShown) {
  const { bundle, io } = useWorkbench();
  const { engine } = useEffectEngine();
  const leds = useMemo(() => ledPositions(bundle.topology), [bundle.topology]);
  const names = bundle.extensionEffectNames;
  const palettes = bundle.extensionPaletteNames;
  const [board, setBoard] = useState<Effects | null>(null);
  const [colors, setColors] = useState<ReadonlyMap<number, LightingRgb8>>(new Map());

  const running = shown.effects;
  // Each running effect's settings are read from the keyboard when first shown.
  const effect = running?.effect;
  const overlay = running?.overlay;
  const load = io.loadExtensionParams;
  useEffect(() => {
    for (const each of [effect, overlay]) if (each !== undefined && each !== null) load(each);
  }, [effect, overlay, load]);

  useEffect(() => {
    if (!engine || leds.ids.length === 0) return;
    const made = engine.board(leds.xy, 0, -1);
    setBoard(made);
    return () => {
      setBoard(null);
      made.free();
    };
  }, [engine, leds]);

  useEffect(() => {
    const inEngine = (index: number) => engine?.effects.indexOf(names[index] ?? "") ?? -1;
    const first = running ? inEngine(running.effect) : -1;
    const second = running && running.overlay !== null ? inEngine(running.overlay) : -1;
    const palette = Math.max(0, engine?.palettes.indexOf(palettes[running?.palette ?? 0] ?? "") ?? 0);
    // An effect the app does not have stays dark rather than showing another.
    const drawn = board !== null && running !== null && first >= 0 && running.value > 0;
    if (drawn) {
      board.select(first, second);
      for (const { effect: of, values } of running.params) {
        const at = inEngine(of);
        if (at >= 0) values.forEach((value, index) => board.set_param(at, index, value));
      }
      board.set_program(Uint8Array.from(running.program));
    }
    const dark = running ? new Uint8Array(leds.ids.length * 3) : null;
    const tick = () => {
      const now = lightClock();
      const effects = drawn ? board.frame(now, palette, running.value, running.speed) : dark;
      const next = lightColors({ ledIds: leds.ids, background: shown.background, effects, cells: shown.cells, brightness: shown.brightness }, now);
      setColors((last) => (sameColors(last, next) ? last : next));
    };
    tick();
    const moves =
      shown.brightness > 0 &&
      (drawn || [...shown.cells.values()].some((cell) => !("Solid" in cell.effect)) || (!running && shown.background?.mode === "Breathe"));
    if (!moves) return;
    const timer = setInterval(tick, FRAME_MS);
    return () => clearInterval(timer);
  }, [engine, board, running, shown, leds, names, palettes]);

  /** A key press, for the effects that answer typing. */
  const hit = useCallback(
    (ledId: number) => {
      const slot = leds.ids.indexOf(ledId);
      if (slot >= 0) board?.hit(slot);
    },
    [board, leds],
  );
  return { colors, hit };
}

function sameColors(a: ReadonlyMap<number, LightingRgb8>, b: ReadonlyMap<number, LightingRgb8>): boolean {
  if (a.size !== b.size) return false;
  for (const [led, color] of b) {
    const was = a.get(led);
    if (!was || was.r !== color.r || was.g !== color.g || was.b !== color.b) return false;
  }
  return true;
}
