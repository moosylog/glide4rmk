// The Appearance tab of the key editor (ADR 0094), laid out and worded as
// GLIDE's: the colors, picture, label and note GLIDE gives a key, as it is on
// the layer shown. They are the layout's notes, not the keyboard's: nothing is
// sent, the layout file keeps them, and each change is one Undo step. With
// several keys selected a change goes to all of them; with Paint on, keys
// clicked or dragged over take Background and Color.

import { useCallback, useState, type ReactNode } from "react";
import { decorationAt, type DecorationPatch, KEY_COLOR_PRESETS } from "../../model/decorations";
import { selectedKeys } from "../../model/key-selection";
import { ColorChoice, type ColorPaletteView } from "../shared/color/ColorChoice";
import { cx } from "../shared/cx";
import { appearanceOf } from "../shared/keyface/keyLook";
import { Picture } from "../shared/keyface/Picture";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { EditIcon, EyeIcon, EyeOffIcon, PaintIcon, RemoveIcon } from "../shared/appearanceIcons";
import { appearanceStore, useAppearance } from "./appearanceStore";
import { AppearanceText } from "./AppearanceText";
import { IconPicker } from "./IconPicker";
import { useKeyColors } from "./useKeyColors";

/** GLIDE's limits for a key's label and description. */
const LABEL_MAX = 30;
const DESCRIPTION_MAX = 250;

/** A field's name on the left (above it on phones), its control on the right. */
function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <div className="pt-1.5 text-small font-semibold text-mute max-sm:pt-0">{name}</div>
      <div className="min-w-0">{children}</div>
    </>
  );
}

/** A small toggle with an icon, for the tab's top corner. */
function Toggle({ on, title, onClick, children }: { on: boolean; title: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={title}
      onClick={onClick}
      className={cx(
        "flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-small font-semibold transition-colors",
        on ? "border-transparent bg-accent-fill text-on-accent" : "border-line-strong text-mute hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function KeyAppearance() {
  const term = useTerms();
  const colors = useKeyColors();
  const { bundle, state, io } = useWorkbench();
  const { hidden, painting, brush } = useAppearance();
  const [picking, setPicking] = useState(false);
  const closePicker = useCallback(() => setPicking(false), []);
  const selection = state.view.selection?.type === "key" ? state.view.selection : null;
  const layer = state.view.uiLayer;
  const offsetOf = (key: { row: number; col: number }) => key.row * bundle.caps.num_cols + key.col;
  const offsets = selection ? selectedKeys(selection).map(offsetOf) : [];
  // What the fields show: the key edited last.
  const own = selection ? decorationAt(state.notes.decorations, layer, offsetOf(selection)) : undefined;
  const ink = appearanceOf(own)?.ink;
  const target = `${layer}:${offsets.join()}`;
  const change = (patch: DecorationPatch) => io.decorate(layer, offsets, patch);
  // While painting, Background and Color show the brush (what every painted key gets).
  const shown = painting ? brush : own;
  const pickColor = (patch: { background?: string | null; color?: string | null }) => {
    appearanceStore.setBrush(patch);
    change(patch);
  };
  const background: ColorPaletteView = {
    ...colors,
    recolor(from, to) {
      appearanceStore.setBrush({ background: to });
      return colors.recolor(from, to);
    },
  };
  const colorField = ({ kind, noneTitle, name, palette }: { kind: "background" | "color"; noneTitle: string; name: string; palette: ColorPaletteView }) => (
    <ColorChoice
      value={shown?.[kind] ?? null}
      presets={KEY_COLOR_PRESETS}
      palette={palette}
      onPick={(color) => pickColor({ [kind]: color })}
      noneTitle={noneTitle}
      alpha
      name={name}
      editIcon={<EditIcon size={9} />}
    />
  );

  return (
    <div className="flex w-full max-w-[720px] flex-col gap-5 pl-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-small font-semibold text-accent">{offsets.length > 1 ? `${offsets.length} keys: changes apply to all of them` : ""}</span>
        <Toggle
          on={!hidden}
          onClick={appearanceStore.toggleHidden}
          title={hidden ? "Show colors, icons and labels on the keyboard" : "Hide colors, icons and labels on the keyboard, to see what each key does"}
        >
          {hidden ? <EyeOffIcon /> : <EyeIcon />}
          {hidden ? "Hidden" : "Shown"}
        </Toggle>
        <Toggle
          on={painting}
          onClick={() => appearanceStore.togglePaint(own)}
          title={painting ? "Stop painting" : "Paint: click or drag over keys to give them this background and color"}
        >
          <PaintIcon />
          Paint
        </Toggle>
      </div>
      {!selection && !painting && (
        <p className="-mt-2 rounded-xl bg-accent/10 p-3 text-body text-ink">
          Select a key on the keyboard first to change how it looks (Ctrl/Cmd-click or Shift-click selects several). Or turn on Paint and click keys.
        </p>
      )}
      {painting && <div className="-mt-3 text-small text-accent">Click or drag over keys to give them this background and color (none removes it). Switch tabs to stop.</div>}

      <div className="grid grid-cols-[88px_1fr] items-start gap-x-4 gap-y-4 max-sm:grid-cols-1 max-sm:gap-y-1.5">
        <Row name={term("appearance.background")}>{colorField({ kind: "background", noneTitle: "No background", name: term("appearance.swatchBackground"), palette: background })}</Row>
        <Row name={term("appearance.color")}>{colorField({ kind: "color", noneTitle: "Default color", name: term("appearance.swatchColor"), palette: { ...colors, yours: [] } })}</Row>
        <Row name={term("appearance.icon")}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPicking(true)}
              title={own?.icon ? `${own.icon}: click to change` : "Choose an icon"}
              aria-label={own?.icon ? `${own.icon}: click to change` : "Choose an icon"}
              className={cx(
                "flex size-10 cursor-pointer items-center justify-center rounded-lg border border-line-strong p-2 hover:border-accent",
                !own?.background && "border-dashed bg-raised text-ink",
              )}
              style={{ background: own?.background, color: ink }}
            >
              {own?.icon ? <Picture name={own.icon} /> : <span className="text-heading leading-none text-mute">+</span>}
            </button>
            {own?.icon && (
              <button
                type="button"
                onClick={() => change({ icon: null })}
                title="Remove the icon"
                aria-label="Remove the icon"
                className="flex size-6 cursor-pointer items-center justify-center rounded-full text-mute hover:bg-hover hover:text-ink"
              >
                <RemoveIcon />
              </button>
            )}
          </div>
          {picking && (
            <IconPicker
              current={own?.icon}
              color={ink}
              background={own?.background}
              onPick={(icon) => {
                setPicking(false);
                change({ icon });
              }}
              onClose={closePicker}
            />
          )}
        </Row>
        <Row name={term("appearance.label")}>
          <AppearanceText
            key={target}
            name={term("appearance.label")}
            value={own?.label ?? ""}
            max={LABEL_MAX}
            placeholder="Text on the key"
            onSave={(label) => change({ label })}
          />
        </Row>
        <Row name={term("appearance.description")}>
          <AppearanceText
            key={target}
            multiline
            name={term("appearance.description")}
            value={own?.description ?? ""}
            max={DESCRIPTION_MAX}
            placeholder="A note about this key"
            onSave={(description) => change({ description })}
          />
        </Row>
      </div>
    </div>
  );
}
