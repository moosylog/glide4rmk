// The parts of the Lights panel's effect choices: the palette select,
// one of an effect's own settings and their heading, and the line on RGB Studio's Custom.

import { same } from "../../model/deep-equal";
import { Slider } from "../lighting/Slider";
import { PaletteStrip } from "../lighting/PaletteStrip";
import { Button } from "../shared/kit";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { RemoveEffect } from "./RemoveEffect";
import { openProperties } from "./store";
import type { EffectsDraft, ParamBlock } from "./useEffectsDraft";
import { useStudioLine } from "./use-studio-line";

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

/** "Rain only" over one effect's own settings, with Defaults for all of them. */
export function EffectOwnHeading({ fx, block }: { fx: EffectsDraft; block: ParamBlock }) {
  const term = useTerms();
  return (
    <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-2">
      <span className="text-small font-semibold text-mute">{term("lights.only", { effect: fx.effectName(block.effect) })}</span>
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
  );
}

/** One of an effect's own settings, under the firmware's name unless given another. */
export function EffectParam({ fx, block, index, label, wide }: { fx: EffectsDraft; block: ParamBlock; index: number; label?: string; wide?: boolean }) {
  const param = block.items[index];
  return (
    <Slider
      key={`${block.effect}:${index}:${param.name}`}
      label={label ?? param.name}
      wide={wide}
      min={param.min}
      max={param.max}
      value={block.values[index]}
      onChange={(value) => fx.slideParam(block.effect, index, value)}
      onRelease={(value) => fx.setParam(block.effect, index, value)}
    />
  );
}
