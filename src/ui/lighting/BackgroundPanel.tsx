// The VIA-style background under every key's own light (mode, HSV, speed);
// the Lights switch and brightness are LightsPanel's. A pick is stored at once
// with io.setLightingState, a slider when it is let go (ADR 0103). Under Lights,
// Advanced.

import { useState } from "react";
import type { LightingBackgroundMode } from "../../model/lighting-types";
import { useWorkbench } from "../shared/state";
import { wireHsvCss } from "./decor";
import { Segmented } from "../shared/kit";
import { Slider } from "./Slider";
import { useTerms } from "../shared/terms";
import { lightingStateOf } from "../../workbench/wanted";

const MODES: LightingBackgroundMode[] = ["Solid", "Breathe"];

export function BackgroundPanel() {
  const { state, io } = useWorkbench();
  const term = useTerms();
  const device = lightingStateOf(state);
  /** The background while one of its sliders is dragged. */
  const [sliding, setSliding] = useState<NonNullable<ReturnType<typeof lightingStateOf>>["background"] | null>(null);

  if (!device) return null;

  const bg = sliding ?? device.background;
  const setBg = (patch: Partial<typeof bg>) => {
    setSliding(null);
    void io.setLightingState({
      output_enabled: device.output_enabled,
      output_brightness: device.output_brightness,
      background: { ...bg, ...patch },
    });
  };
  const slide = (field: "hue" | "saturation" | "value" | "speed") => ({
    onChange: (value: number) => setSliding({ ...bg, [field]: value }),
    onRelease: (value: number) => setBg({ [field]: value }),
  });
  return (
    <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-center justify-between text-body text-mute">
          <span className="flex items-center gap-2">
            {term("rgb.background")}
            <span
              className="size-3 rounded-full border border-line"
              style={{
                background: bg.enabled
                  ? wireHsvCss(bg.hue, bg.saturation, bg.value)
                  : "transparent",
              }}
            />
          </span>
          <input
            type="checkbox"
            checked={bg.enabled}
            onChange={(e) => setBg({ enabled: e.target.checked })}
            className="accent-(--color-accent)"
          />
        </label>

        {bg.enabled && (
          <>
            <Segmented
              size="sm"
              items={MODES.map((mode) => ({ value: mode, label: mode }))}
              value={bg.mode}
              onChange={(mode) => setBg({ mode })}
            />
            <Slider
              label="Hue"
              value={bg.hue}
              {...slide("hue")}
              track="linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
            />
            <Slider
              label="Saturation"
              value={bg.saturation}
              {...slide("saturation")}
              track={`linear-gradient(to right, white, ${wireHsvCss(bg.hue, 255, 255)})`}
            />
            <Slider
              label={term("rgb.bgValue")}
              value={bg.value}
              {...slide("value")}
              track={`linear-gradient(to right, black, ${wireHsvCss(bg.hue, bg.saturation, 255)})`}
            />
            {bg.mode !== "Solid" && (
              <Slider label="Speed" percent value={bg.speed} {...slide("speed")} />
            )}
          </>
        )}

    </div>
  );
}
