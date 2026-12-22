import { describe, expect, it } from "vitest";
import { ledPositions } from "./led-positions";

const key = (col: number) => ({ row: 0, col });
const led = (id: number, col: number, position?: { x: number; y: number; z: number }) => ({ id, key: key(col), position, zone_start: 0, zone_len: 0 });
const centre = (col: number, x: number) => ({ matrix: key(col), center: { x, y: 7, z: 0 }, size: { width: 1, height: 1 }, rotation: 0 });

describe("ledPositions", () => {
  it("takes the LED's position, else its key's centre, in slot order", () => {
    const { ids, xy } = ledPositions({ leds: [led(5, 0, { x: 1, y: 2, z: 0 }), led(3, 1), led(9, 2)], physicalKeys: [centre(0, 100), centre(1, 200)] });
    expect(ids).toEqual([5, 3, 9]);
    expect([...xy]).toEqual([1, 2, 200, 7, 0, 0]);
  });
});
