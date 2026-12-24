// The key menu's colours, as in GLIDE's: your colours (lit in the layout, most
// used first, the presets left out) and the presets, then no colour (Off). A pick gives the key, or
// every selected key, that light: the Key tab's own change, so it is
// one Undo step and reaches the keyboard as every other light change does.

import type { ReactNode } from "react";
import type { LightingRgb8 } from "../../model/lighting-types";
import { hexToRgb, LED_PRESET_HEX, rgbToHex } from "../../model/lighting/color";
import { shownColor, withColor } from "../../model/lighting/key-light";
import { ledsOf, selectedKeys } from "../../model/key-selection";
import { NoneSwatch, Swatch } from "../shared/color/ColorChoice";
import { useTerms } from "../shared/terms";
import { showToast } from "../shared/messages/store";
import { useWorkbench } from "../shared/state";
import type { KeyLights } from "./useKeyLights";

function Swatches({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-caption text-mute">{title}</span>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

/** The colours for a key with an LED (`led`), on a board that stores lights. */
export function KeyMenuLight({ led, lights, onPicked }: { led: number; lights: KeyLights; onPicked: () => void }) {
  const { bundle, state } = useWorkbench();
  const term = useTerms();
  const light = lights.lightOf(led);
  const current = shownColor(light);
  const onPick = async (color: LightingRgb8 | null) => {
    onPicked();
    // The menu opened on one of several selected keys keeps them selected: each with an LED gets it.
    const keys = selectedKeys(state.view.selection);
    const result = await lights.set(withColor(light, color), keys.length > 1 ? ledsOf(bundle.model.keys, keys) : [led]);
    if (!result.ok && !result.guarded) showToast(`The light was not changed: ${result.message}`, { tone: "danger" });
  };
  const own = lights.ownColors();
  const chosen = (hex: string) => current !== null && rgbToHex(current) === hex;
  const pick = (hex: string) => void onPick(hexToRgb(hex));
  return (
    <div className="flex flex-col gap-2 px-4 pt-1 pb-2">
      {own.length > 0 && (
        <Swatches title={`Your colors · ${own.length}`}>
          {own.map((hex) => {
            const { keys } = lights.colors.usage(hex);
            return (
              <Swatch small key={hex} color={hex} chosen={chosen(hex)} title={`${hex.toUpperCase()} · used on ${keys} key${keys === 1 ? "" : "s"}`} onPick={() => pick(hex)} />
            );
          })}
        </Swatches>
      )}
      <Swatches title="Presets">
        {LED_PRESET_HEX.map((hex) => (
          <Swatch small key={hex} color={hex} chosen={chosen(hex)} title={hex.toUpperCase()} onPick={() => pick(hex)} />
        ))}
        <NoneSwatch small title={term("keyLight.off")} chosen={light.kind === "off"} onPick={() => void onPick(null)} />
      </Swatches>
    </div>
  );
}
