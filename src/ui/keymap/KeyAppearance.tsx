// The Appearance tab of the key editor (ADR 0094): the colour, label and
// picture GLIDE gives a key, as it is on the layer shown. They are the layout's
// notes, not the keyboard's: nothing is sent, the layout file keeps them, and
// each change is one Undo step.

import { useEffect, useState } from "react";
import { DECORATION_COLOURS, DECORATION_PICKER_START, decorationAt, withDecoration, type KeyDecoration } from "../../model/decorations";
import { iconData } from "../keyface/keyIconData";
import { searchPictures } from "../keyface/pictures";
import { Button, cx, TextInput } from "../kit";
import { useWorkbench } from "../state";
import { useTerms } from "../terms";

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
  if (!selection) return <p className="text-ui text-mute">Select a key to give it a colour, a label or a picture.</p>;

  const change = (next: Partial<KeyDecoration>) => {
    const merged = { ...given, ...next };
    if (JSON.stringify(merged) === JSON.stringify(given ?? {})) return;
    io.setDecorations(withDecoration(state.notes.decorations, layer, offset, merged));
  };
  const clear = () => io.setDecorations(withDecoration(state.notes.decorations, layer, offset, undefined));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Key colour">
        {DECORATION_COLOURS.map((colour) => (
          <button
            key={colour}
            type="button"
            title={colour}
            aria-label={`Colour ${colour}`}
            aria-pressed={given?.background === colour}
            onClick={() => change({ background: colour })}
            style={{ background: colour }}
            className={cx("size-5 shrink-0 cursor-pointer rounded-full border border-line-strong", given?.background === colour && "ring-2 ring-accent ring-offset-2 ring-offset-panel")}
          />
        ))}
        <input
          type="color"
          aria-label="Pick a colour"
          value={given?.background && /^#[0-9a-f]{6}$/i.test(given.background) ? given.background : DECORATION_PICKER_START}
          onBlur={(event) => change({ background: event.target.value })}
          className="size-6 cursor-pointer rounded border border-line bg-well p-0"
        />
        <Button variant="ghost" disabled={!given?.background} onClick={() => change({ background: "" })}>
          {term("appearance.noColour")}
        </Button>
      </div>
      <label className="flex flex-col gap-1 text-small text-mute">
        Label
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
      <p className="text-small text-mute">Kept in the layout file; the keyboard does not store them.</p>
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
