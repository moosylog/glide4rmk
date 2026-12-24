// The one color field (ADR 0122), as GLIDE's ColorChoice, wherever a key or
// light color is picked: "none" first when it means something, the presets,
// your colors (most used first; double-click one, or its pencil, to change it
// everywhere), then the browser's color picker in a circle beside a hex field.
// It works on hex strings; which colors are yours, and what a change of one
// does, come with the palette (model/color-palette.ts).

import { useEffect, useState, type ReactNode } from "react";
import { LED_PRESET_HEX } from "../../../model/lighting/color";
import { showToast } from "../messages/store";
import { cx } from "../cx";
import { PencilIcon } from "../icons";

export interface ColorPaletteView {
  /** Your colors, most used first. */
  yours: readonly string[];
  usage: (color: string) => { keys: number; layers: number };
  /** Changes a color everywhere; says how many keys changed. */
  recolor: (from: string, to: string) => number;
  /** What the button that changes it everywhere says. */
  applyLabel: string;
}

const same = (a: string | null, b: string | null) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
const RING = "ring-2 ring-accent ring-offset-2 ring-offset-panel";
/** What the browser's picker opens on when there is no color yet. */
const PICKER_START = LED_PRESET_HEX[LED_PRESET_HEX.length - 1];
/** The browser's picker takes `#rrggbb` only. */
const pickerValue = (color: string | null) => (color && /^#[0-9a-f]{6}/i.test(color) ? color.slice(0, 7).toLowerCase() : PICKER_START);

/** A typed color as `#rrggbb`, or with `alpha` `#rrggbbaa` too (the "#" may be left out); null when it is none. */
function parseHex(text: string, alpha: boolean): string | null {
  const digits = /^#?([0-9a-f]{6}(?:[0-9a-f]{2})?)$/i.exec(text.trim())?.[1];
  return digits && (alpha || digits.length === 6) ? `#${digits}` : null;
}

export function Swatch({ color, chosen, title, onPick, onDoubleClick, small }: {
  color: string;
  chosen: boolean;
  title: string;
  onPick: () => void;
  onDoubleClick?: () => void;
  /** GLIDE's menu size, so a row of presets fits a menu. */
  small?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={chosen}
      onClick={onPick}
      onDoubleClick={onDoubleClick}
      style={{ background: color }}
      className={cx("shrink-0 cursor-pointer rounded-full border border-line-strong transition-transform hover:scale-125", small ? "size-4" : "size-5", chosen && RING)}
    />
  );
}

/** No color: a struck-through ring. */
export function NoneSwatch({ title, chosen, onPick, small }: { title: string; chosen: boolean; onPick: () => void; small?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={chosen}
      onClick={onPick}
      className={cx("group relative flex shrink-0 cursor-pointer items-center justify-center rounded-full", small ? "size-4" : "size-5", chosen && RING)}
    >
      <span className="absolute inset-0 rounded-full border-2 border-mute group-hover:border-ink" />
      <span className="absolute h-[120%] w-0.5 rotate-45 bg-mute group-hover:bg-ink" />
    </button>
  );
}

/** The browser's color picker, as a round swatch. */
function Picker({ value, onPick, title = "Pick any color" }: { value: string; onPick: (hex: string) => void; title?: string }) {
  return (
    <span title={title} className="relative size-5 shrink-0 overflow-hidden rounded-full border border-line-strong">
      <input
        type="color"
        aria-label={title}
        value={value}
        onChange={(event) => onPick(event.target.value)}
        className="absolute -top-2 -left-2 size-10 cursor-pointer"
      />
    </span>
  );
}

/** A picker and a hex field; a hex value is saved on Enter or when the field is left, a wrong one turns red. */
function HexField({ value, alpha, onPick }: { value: string | null; alpha: boolean; onPick: (color: string) => void }) {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  useEffect(() => {
    setText("");
    setBad(false);
  }, [value]);
  const save = () => {
    if (!text.trim()) return setBad(false);
    const color = parseHex(text, alpha);
    if (!color) return setBad(true);
    onPick(color);
    setText("");
  };
  return (
    <span
      className={cx(
        "flex items-center gap-1.5 rounded-full border bg-raised py-0.5 pr-2.5 pl-1",
        bad ? "border-danger" : "border-line-strong",
      )}
    >
      <Picker value={pickerValue(value)} onPick={onPick} />
      <input
        type="text"
        aria-label="Hex color"
        placeholder={value ? value.toUpperCase() : "#HEX"}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setBad(false);
        }}
        onBlur={save}
        onKeyDown={(event) => event.key === "Enter" && save()}
        className="w-[4.5rem] bg-transparent font-mono text-small text-mute uppercase outline-none placeholder:text-mute"
      />
    </span>
  );
}

export function ColorChoice({
  value,
  presets,
  palette,
  onPick,
  noneTitle,
  alpha = false,
  name,
  editIcon = <PencilIcon size={8} />,
}: {
  value: string | null;
  presets: readonly string[];
  palette: ColorPaletteView;
  onPick: (color: string | null) => void;
  /** When set, a first choice that picks no color, titled this. */
  noneTitle?: string;
  /** Whether `#rrggbbaa` may be typed, as GLIDE allows for key colors. */
  alpha?: boolean;
  /** What the color is, said before each swatch's hex ("Background"). */
  name?: string;
  editIcon?: ReactNode;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [hex, setHex] = useState("");
  const startEdit = (color: string) => {
    setEditing(color);
    setHex(color.toUpperCase());
  };
  const applyEdit = () => {
    if (!editing) return;
    const to = parseHex(hex, false)?.toUpperCase();
    if (!to) return void showToast("Enter a hex color: six digits, like E55F2E", { tone: "danger" });
    const count = palette.recolor(editing, to);
    setEditing(null);
    showToast(count ? `${count} key${count === 1 ? "" : "s"} changed to ${to}` : "No keys use that color");
  };
  const counted = editing && palette.usage(editing);
  const titleOf = (color: string) => (name ? `${name} ${color}` : color.toUpperCase());

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2.5">
        {noneTitle && <NoneSwatch title={noneTitle} chosen={!value} onPick={() => onPick(null)} />}
        {presets.map((color) => (
          <Swatch key={color} color={color} title={titleOf(color)} chosen={same(value, color)} onPick={() => onPick(color)} />
        ))}
        {palette.yours.length > 0 && <span className="h-5 w-px shrink-0 bg-line-strong" aria-hidden />}
        {palette.yours.map((color) => (
          <span key={`yours-${color}`} className="relative inline-flex">
            <Swatch
              color={color}
              title={`${titleOf(color)} (in this layout; double-click to change it everywhere)`}
              chosen={same(value, color)}
              onPick={() => onPick(color)}
              onDoubleClick={() => startEdit(color)}
            />
            {same(value, color) && !same(editing, color) && (
              <button
                type="button"
                title="Change this color everywhere"
                aria-label="Change this color everywhere"
                onClick={() => startEdit(color)}
                className="absolute -top-2 -right-2 flex size-3.5 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-panel text-ink hover:bg-accent-fill"
              >
                {editIcon}
              </button>
            )}
          </span>
        ))}
        <HexField value={value} alpha={alpha} onPick={onPick} />
      </div>
      {editing && counted && (
        <div className="flex w-fit flex-wrap items-center gap-2 rounded-xl border border-line-strong bg-raised px-3 py-2 text-small text-mute">
          <Picker value={pickerValue(parseHex(hex, true) ?? editing)} onPick={(next) => setHex(next.toUpperCase())} title="New color" />
          <input
            type="text"
            autoFocus
            aria-label="New color as hex"
            value={hex}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setHex(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") applyEdit();
              else if (event.key === "Escape") {
                event.stopPropagation();
                setEditing(null);
              }
            }}
            className="w-24 rounded border border-line-strong bg-panel px-2 py-0.5 font-mono text-ink uppercase outline-none"
          />
          <span>
            Used on {counted.keys} key{counted.keys === 1 ? "" : "s"} in {counted.layers} layer{counted.layers === 1 ? "" : "s"}
          </span>
          <button type="button" onClick={applyEdit} className="cursor-pointer rounded bg-accent-fill px-2 py-0.5 text-on-accent">
            {palette.applyLabel}
          </button>
          <button type="button" onClick={() => setEditing(null)} className="cursor-pointer rounded border border-line-strong px-2 py-0.5">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
