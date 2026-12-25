import { describe, expect, it } from "vitest";
import { guardLevel } from "./useGuardLevel";

describe("Guard's level", () => {
  it("is the worst thing found, counted alone; cleanup tips raise nothing", () => {
    expect(guardLevel({ total: 0, error: 0, warning: 0, info: 0 })).toEqual({ level: "fine", count: 0 });
    expect(guardLevel({ total: 4, error: 0, warning: 0, info: 4 })).toEqual({ level: "fine", count: 0 });
    expect(guardLevel({ total: 5, error: 0, warning: 2, info: 3 })).toEqual({ level: "warning", count: 2 });
    expect(guardLevel({ total: 6, error: 1, warning: 2, info: 3 })).toEqual({ level: "broken", count: 1 });
  });
});
