// Select and Paint, as the Lights panel's Key colors and Status tabs show
// them: Paint makes `light` the brush; Select gathers keys for one choice.
// With no light to paint with there is no Paint.

import { BrushIcon, MarqueeIcon } from "../icons";
import { cx } from "../cx";
import { modifierLook } from "../keyface/modifiers";
import { detectOs } from "../preferences";
import type { KeyLight } from "../../model/lighting/key-light";
import { lightView, useLightView } from "./lightView";
import { onApple } from "../keymap/useKeySelection";

const toolClass = (on: boolean) =>
  cx(
    "flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-body font-semibold transition-colors",
    on ? "border-accent bg-accent-fill text-on-accent" : "border-line-strong text-ink hover:border-mute",
  );

export function PaintTools({ light }: { light: KeyLight | null }) {
  const view = useLightView();
  return (
    <>
      <button
        type="button"
        aria-pressed={view.selecting}
        title={`Select several keys. Also: ${modifierLook(onApple() ? "gui" : "ctrl", detectOs()).symbol} with a click or a drag, Shift with a click.`}
        onClick={() => lightView.setSelecting(!view.selecting)}
        className={toolClass(view.selecting)}
      >
        <MarqueeIcon size={13} /> Select
      </button>
      {(light || view.brush) && <button
        type="button"
        aria-pressed={view.brush !== null}
        onClick={() => lightView.setBrush(view.brush ? null : light)}
        className={toolClass(view.brush !== null)}
      >
        <BrushIcon size={13} /> Paint
      </button>}
    </>
  );
}
