// The Appearance tab of the key editor (ADR 0094): the colour, label and
// picture GLIDE gives a key, as it is on the layer shown. They are the layout's
// notes, not the keyboard's: nothing is sent, the layout file keeps them, and
// each change is one Undo step.

import { useEffect, useState } from "react";
import { KEY_COLOR_PRESETS, decorationAt, withDecoration, type KeyDecoration } from "../../model/decorations";
import { iconData } from "../keyface/keyIconData";
import { searchPictures } from "../keyface/pictures";
import { ColorChoice } from "../color/ColorChoice";
import { Button, TextInput } from "../kit";
import { cx } from "../cx";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";
import { useKeyColors } from "./useKeyColors";

/** One picture, small, in the text colour. */
function PictureThumb({ name }: { name: string }) {
  const icon = iconData(name);
  if (!icon) return null;
  return (
    <svg
      viewBox={icon.viewBox}
      className="size-5"
      fill={icon.fill}
      stroke={icon.stroke}
      strokeWidth={icon.strokeWidth}
      strokeLinecap={icon.strokeLinecap as "round" | undefined}
      strokeLinejoin={icon.strokeLinejoin as "round" | undefined}
      aria-hidden="true"
      // Static markup from the repo's picture data, never user input.
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}

export function KeyAppearance() {
  const term = useTerms();
  const colors = useKeyColors();
  const { bundle, state, io } = useWorkbench();
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const layer = state.view.uiLayer;
  const offset = selection ? selection.row * bundle.caps.num_cols + selection.col : -1;
  const given = selection ? decorationAt(state.notes.decorations, layer, offset) : undefined;
  const [label, setLabel] = useState(given?.label ?? "");
  const [icon, setIcon] = useState(given?.icon ?? "");
  // Another key, another layer or an Undo shows what the layout now says.
  useEffect(() => {
    setLabel(given?.label ?? "");
    setIcon(given?.icon ?? "");
  }, [layer, offset, given?.label, given?.icon]);
  if (!selection) return <p className="text-ui text-mute">Select a key to give it a color, a label or a picture.</p>;

  const change = (next: Partial<KeyDecoration>) => {
    const merged = { ...given, ...next };
    if (JSON.stringify(merged) === JSON.stringify(given ?? {})) return;
    io.setNotes({ decorations: withDecoration(state.notes.decorations, layer, offset, merged) });
  };
  const clear = () => io.setNotes({ decorations: withDecoration(state.notes.decorations, layer, offset, undefined) });

  return (
    <div className="flex flex-col gap-3">
      <ColorChoice
        value={given?.background ?? null}
        presets={KEY_COLOR_PRESETS}
        palette={colors}
        onPick={(background) => change({ background: background ?? "" })}
        noneTitle={term("appearance.noColour")}
        alpha
        name={term("appearance.background")}
      />
      <label className="flex flex-col gap-1 text-small text-mute">
        {term("appearance.label")}
        <TextInput
          value={label}
          placeholder="What the key does"
          onChange={(event) => setLabel(event.target.value)}
          onBlur={() => change({ label })}
          onKeyDown={(event) => event.key === "Enter" && change({ label })}
        />
      </label>
      <label className="flex flex-col gap-1 text-small text-mute">
        Picture
        <TextInput
          value={icon}
          placeholder="Search pictures, or a name as GLIDE writes it"
          onChange={(event) => setIcon(event.target.value)}
          onBlur={() => change({ icon })}
          onKeyDown={(event) => event.key === "Enter" && change({ icon })}
        />
      </label>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Pictures">
        {searchPictures(icon, 24).map((name) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={`Picture ${name}`}
            aria-pressed={given?.icon === name}
            onClick={() => {
              setIcon(name);
              change({ icon: name });
            }}
            className={cx(
              "flex size-8 cursor-pointer items-center justify-center rounded border border-line bg-well text-ink",
              given?.icon === name && "ring-2 ring-accent",
            )}
          >
            <PictureThumb name={name} />
          </button>
        ))}
      </div>
      {given && (
        <div>
          <Button variant="outline" onClick={clear}>
            Remove all three
          </Button>
        </div>
      )}
    </div>
  );
}
