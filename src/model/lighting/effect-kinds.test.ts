import { describe, expect, it } from "vitest";
import { canHideBelow, effectKind, groupedEffects } from "./effect-kinds";
import { PALETTEFX_PACK } from "../../session/mock/effect-pack";

describe("effect kinds", () => {
  it("groups the MoErgo firmware's effects, in the firmware's order", () => {
    const groups = groupedEffects(PALETTEFX_PACK.effects);
    expect(groups.map((group) => [group.kind, group.effects.map((effect) => effect.name)])).toEqual([
      ["moving", ["Gradient", "Flow", "Vortex", "Sparkle", "Ripple", "Rain"]],
      ["typing", ["Reactive", "Crosshair", "Tracer", "Keyfall", "Shockwave", "Comet"]],
      ["other", ["Custom"]],
    ]);
    expect(groups.flatMap((group) => group.effects.map((effect) => effect.index))).toEqual(PALETTEFX_PACK.effects.map((_, i) => i));
  });

  it("puts a name it does not know under Other", () => {
    expect(effectKind("Aurora")).toBe("other");
    expect(groupedEffects(["Aurora"])).toHaveLength(1);
  });

  it("warns about effects that move on their own, Rain excepted", () => {
    expect(PALETTEFX_PACK.effects.filter(canHideBelow)).toEqual(["Gradient", "Flow", "Vortex", "Sparkle", "Ripple"]);
  });
});
