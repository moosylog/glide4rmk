// The parts of the Lights panel's effect choices: the palette select,
// each staged effect's own settings, and the line on RGB Studio's Custom.

import { same } from "../../model/deep-equal";
import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import { Slider } from "../lighting/Slider";
import { PaletteStrip } from "../lighting/PaletteStrip";
import { Button } from "../kit";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useCapabilities } from "../use-capabilities";
import { RemoveEffect } from "./RemoveEffect";
import { openProperties } from "./store";
import type { EffectsDraft } from "./useEffectsDraft";

/** The firmware's palettes as a select. */
export function PaletteSelect({ names, value, onChange }: {
  names: string[];
  value: number;
  onChange: (index: number) => void;
}) {
  const term = useTerms();
  return (
    <label className="flex items-center justify-between gap-3 text-body text-mute">
      <span className="whitespace-nowrap">{term("rgb.palette")}</span>
      <PaletteStrip name={names[value] ?? ""} />
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="min-w-0 max-w-[60%] rounded-lg border border-line bg-well px-2 py-1 text-body text-ink"
      >
        {names.map((name, index) => (
          <option key={index} value={index}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Whether the line on Custom shows: while Custom is picked, and while a program is stored at all, so it can always be removed. */
export function useStudioLine(picked: ReadonlyArray<number | undefined>): boolean {
  const { bundle, state } = useWorkbench();
  const runsPrograms = useCapabilities().has("lighting.program");
  const custom = picked.some((effect) => effect !== undefined && bundle.extensionEffectNames[effect] === PROGRAM_EFFECT);
  return runsPrograms && (custom || (state.want.program ?? []).length > 0);
}

/** What Custom shows: RGB Studio's program, running or waiting for Send; or that there is none yet. */
export function StudioLine({ picked }: { picked: ReadonlyArray<number | undefined> }) {
  const { state } = useWorkbench();
  const term = useTerms();
  const shown = useStudioLine(picked);
  const program = state.want.program ?? [];
  if (!shown) return null;
  const waits = !same(program, state.base.program ?? []);
  const line = program.length === 0 ? term("rgb.studioEmpty") : term(waits ? "rgb.studioWaits" : "rgb.studioRuns", { bytes: program.length });
  return (
    <div className="flex flex-wrap items-center gap-x-2 rounded-lg border border-line-soft bg-well px-3 py-2 text-small text-mute" data-studio-runs>
      <span className="min-w-0 flex-1">{line}</span>
      <button type="button" onClick={() => openProperties("studio")} className="cursor-pointer font-semibold text-accent hover:underline">
        {term("rgb.openStudio")} →
      </button>
      <RemoveEffect />
    </div>
  );
}

/** Each running effect's own settings, with Defaults. */
export function EffectSettings({ fx }: { fx: EffectsDraft }) {
  return (
    <>
      {fx.blocks.map((block) => (
        <div key={block.effect} className="flex flex-col gap-2 border-t border-line-soft pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-small font-semibold text-mute">{fx.effectName(block.effect)}</span>
            <Button
              variant="ghost"
              className="px-1.5 py-0 text-small"
              disabled={block.items.every((param, index) => block.values[index] === param.default)}
              reason="These are the firmware's defaults."
              onClick={() => fx.defaults(block)}
            >
              Defaults
            </Button>
          </div>
          {block.items.map((param, index) => (
            <Slider
              key={`${block.effect}:${index}:${param.name}`}
              label={param.name}
              min={param.min}
              max={param.max}
              value={block.values[index]}
              onChange={(value) => fx.slideParam(block.effect, index, value)}
              onRelease={(value) => fx.setParam(block.effect, index, value)}
            />
          ))}
        </div>
      ))}
    </>
  );
}
