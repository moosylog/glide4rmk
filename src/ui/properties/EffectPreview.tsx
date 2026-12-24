// The little board that plays an effect inside its card (EffectGallery). An
// effect that answers typing gets made-up key presses, so its card never looks
// switched off. Drawn by the firmware's own effect code.

import { useEffect, useMemo, useRef } from "react";
import { cssRgb } from "../../model/lighting/color";
import { effectKind } from "../../model/lighting/effect-kinds";
import { ledPositions } from "../../model/lighting/led-positions";
import { useWorkbench } from "../shared/state";
import { lightClock } from "../lighting/useBoardLights";
import { useEffectEngine } from "../lighting/useEffectEngine";
import { extensionOf, effectProgramOf } from "../../workbench/wanted";

const WIDTH = 112;
const HEIGHT = 36;
const DOT = 2.4;
const FRAME_MS = 60;
/** How often a typing effect's card presses a key, in frames. */
const PRESS_EVERY = 7;
/** A step through the LEDs that lands far from the last one. */
const PRESS_STEP = 29;

/** How the cards play: the palette and speed picked, stored yet or not; `off`: the
 *  effects are off, so a card shows only where the keys are. */
export interface CardPlay {
  palette: number;
  speed: number;
  off: boolean;
}

export function EffectPreview({ name, play }: { name: string; play?: CardPlay }) {
  const { bundle, state } = useWorkbench();
  const { engine } = useEffectEngine();
  const canvas = useRef<HTMLCanvasElement>(null);
  const leds = useMemo(() => ledPositions(bundle.topology), [bundle.topology]);
  const running = extensionOf(state)?.state;
  const paletteName = bundle.extensionPaletteNames[play?.palette ?? running?.palette ?? 0] ?? "";
  const speed = play?.speed ?? running?.speed ?? 128;
  const off = play?.off ?? false;
  const program = effectProgramOf(state);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    const effect = engine?.effects.indexOf(name) ?? -1;
    if (!engine || !context || effect < 0 || leds.ids.length === 0) return;
    const board = engine.board(leds.xy, effect, -1);
    if (program) board.set_program(Uint8Array.from(program));
    const palette = Math.max(0, engine.palettes.indexOf(paletteName));
    const xs = leds.ids.map((_, slot) => leds.xy[slot * 2]);
    const ys = leds.ids.map((_, slot) => leds.xy[slot * 2 + 1]);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const scale = Math.min((WIDTH - 2 * DOT) / (Math.max(...xs) - left || 1), (HEIGHT - 2 * DOT) / (Math.max(...ys) - top || 1));
    const typing = effectKind(name) === "typing";
    // A dark LED still shows where it is, in the theme's line colour.
    const unlit = getComputedStyle(canvas.current!).color;
    let frames = 0;
    const draw = () => {
      if (typing && frames % PRESS_EVERY === 0) board.hit(((frames / PRESS_EVERY) * PRESS_STEP) % leds.ids.length);
      frames++;
      const frame = board.frame(lightClock(), palette, off ? 0 : 255, speed);
      context.clearRect(0, 0, WIDTH, HEIGHT);
      xs.forEach((x, slot) => {
        const [r, g, b] = frame.subarray(slot * 3, slot * 3 + 3);
        context.fillStyle = !off && (r || g || b) ? cssRgb({ r, g, b }) : unlit;
        context.beginPath();
        context.arc(DOT + (x - left) * scale, DOT + (ys[slot] - top) * scale, DOT, 0, 2 * Math.PI);
        context.fill();
      });
    };
    draw();
    const timer = off ? undefined : setInterval(draw, FRAME_MS);
    return () => {
      clearInterval(timer);
      board.free();
    };
  }, [engine, name, leds, paletteName, speed, program, off]);

  return <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden className="h-9 w-full rounded-md bg-well object-contain text-line-strong" data-effect-preview={name} data-effect-off={off || undefined} data-palette={paletteName} data-speed={speed} />;
}
