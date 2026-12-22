// The keyboard's one Lights switch and its brightness, at the top of the RGB
// Overview (ADR 0068). The switch is stored at once and the slider when it is
// let go, each writing the lighting state with only that changed: to the draft,
// or in Live to the keyboard (ADR 0103).

import { useEffect, useMemo, useState } from "react";
import { useWorkbench } from "../state";
import { BigSwitch } from "../properties/BigSwitch";
import { Slider } from "./Slider";
import { useTerms } from "../terms";
import { lightingStateOf, outputModeOf } from "../../workbench/wanted";

/** `onDraft` hears the switch and brightness while the slider is being dragged. */
export function LightsPanel({ onDraft }: { onDraft?: (draft: { on: boolean; brightness: number } | undefined) => void }) {
  const { state, io } = useWorkbench();
  const term = useTerms();
  const device = lightingStateOf(state);
  const [sliding, setSliding] = useState<number | null>(null);
  const on = device?.output_enabled ?? false;
  const pending = useMemo(() => (sliding === null ? undefined : { on, brightness: sliding }), [on, sliding]);
  useEffect(() => onDraft?.(pending), [pending, onDraft]);
  if (!device) return null;

  const set = (part: { output_enabled?: boolean; output_brightness?: number }) =>
    void io.setLightingState({
      output_enabled: device.output_enabled,
      output_brightness: device.output_brightness,
      background: { ...device.background },
      ...part,
    });

  return (
    <div className="flex flex-col gap-2">
      <BigSwitch
        name={term("rgb.lights")}
        state={on ? "On" : "Off: the keyboard stays dark"}
        on={on}
        onChange={(next) => set({ output_enabled: next })}
      />
      {!on && outputModeOf(state)?.wake_layers ? (
        <p className="text-small leading-relaxed text-warn">A wake layer still turns the lights on while it is active.</p>
      ) : null}
      <Slider
        label={term("rgb.brightness")}
        percent
        value={sliding ?? device.output_brightness}
        disabled={!on}
        onChange={setSliding}
        onRelease={(brightness) => {
          setSliding(null);
          set({ output_brightness: brightness });
        }}
      />
    </div>
  );
}
