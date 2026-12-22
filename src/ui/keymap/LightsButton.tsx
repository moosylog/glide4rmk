// The Keymap's sun button (ADR 0016): shows or hides the layer's lighting on
// the keys. Everything else about lights is under the board's Lights switch.

import { LightingIcon } from "../icons";
import { cx } from "../kit";
import { useTerms } from "../terms";

export function LightsButton({ shown, onShown }: {
  /** Whether the canvas shows the layer's lights; undefined when it has none to show. */
  shown: boolean | undefined;
  onShown: (shown: boolean) => void;
}) {
  const term = useTerms();
  if (shown === undefined) return null;
  const label = shown ? term("rgb.hideLights") : term("rgb.showLights");
  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={label}
      title={label}
      onClick={() => onShown(!shown)}
      className={cx(
        "flex size-9 cursor-pointer items-center justify-center rounded-xl border bg-raised shadow-2xl transition-colors",
        shown ? "border-accent text-accent" : "border-line-strong text-mute hover:text-ink",
      )}
    >
      <LightingIcon size={15} />
    </button>
  );
}
