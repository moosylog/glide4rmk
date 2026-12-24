import { describe, expect, it, vi } from "vitest";
import type { KeyView } from "../../model/keyboard";
import { pressesInOrder } from "./canvasPresses";

const key = { row: 0, col: 0 } as KeyView;

describe("pressesInOrder", () => {
  it("takes lighting's brush before Appearance's, and none on a board only for show", () => {
    const [light, look] = [vi.fn(), vi.fn()];
    expect(pressesInOrder({ lighting: { brush: light }, appearance: { brush: look } }).brush).toBe(light);
    expect(pressesInOrder({ lighting: { brush: null }, appearance: { brush: look } }).brush).toBe(look);
    expect(pressesInOrder({ lighting: { inert: true }, appearance: { brush: look } }).brush).toBeNull();
  });

  it("asks the next feature only when the one before did not take the press", () => {
    const after = vi.fn(() => false);
    expect(pressesInOrder({ lighting: { take: () => true }, appearance: { take: after } }).take(key)).toBe(true);
    expect(after).not.toHaveBeenCalled();
    expect(pressesInOrder({ lighting: {}, appearance: { take: after } }).take(key)).toBe(false);
    expect(after).toHaveBeenCalledOnce();
  });

  it("leaves a press alone where no feature says anything", () => {
    const none = pressesInOrder({ lighting: {}, appearance: {} });
    expect([none.inert, none.takeEmpty(), none.waiting(), none.choosing, none.brush]).toEqual([false, false, false, null, null]);
  });
});
