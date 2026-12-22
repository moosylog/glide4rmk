// Where each LED sits, as the effects need it: x, y per LED in the keyboard's
// slot order. The LED's own position, else its key's physical centre; the
// effect code scales them, so any one unit will do. Pure.

import type { LightingTopology } from "../lighting-topology";

export function ledPositions(topology: Pick<LightingTopology, "leds" | "physicalKeys">): { ids: number[]; xy: Int32Array } {
  const centres = new Map(topology.physicalKeys.map((key) => [`${key.matrix.row},${key.matrix.col}`, key.center]));
  const xy = new Int32Array(topology.leds.length * 2);
  topology.leds.forEach((led, slot) => {
    const at = led.position ?? (led.key ? centres.get(`${led.key.row},${led.key.col}`) : undefined);
    xy[slot * 2] = at?.x ?? 0;
    xy[slot * 2 + 1] = at?.y ?? 0;
  });
  return { ids: topology.leds.map((led) => led.id), xy };
}
