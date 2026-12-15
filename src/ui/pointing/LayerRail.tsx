// The touchpad window's left rail, as GLIDE's: "Default — all other layers",
// then one row for each layer where the pad does something else, each with
// remove, and "+ Add a layer…" listing only the layers without one.

import type { PointingMode } from "../../model/action-types";
import { TrashIcon } from "../icons";
import { cx } from "../kit";
import { usePadWords } from "./padWords";

export interface RailRow {
  /** null: the pad's default. */
  layer: number | null;
  mode: PointingMode;
}

export function LayerRail({
  rows,
  selected,
  addable,
  noRoom,
  layerName,
  onSelect,
  onAdd,
  onRemove,
}: {
  rows: RailRow[];
  selected: number | null;
  addable: number[];
  /** Why no layer can be added though some have none: every override is in use. */
  noRoom: string | null;
  layerName: (layer: number) => string;
  onSelect: (layer: number | null) => void;
  onAdd: (layer: number) => void;
  onRemove: (layer: number) => void;
}) {
  const { term, summary } = usePadWords();
  const rowClass = (on: boolean) => cx("rounded-lg transition-colors duration-120", on ? "bg-accent-fill text-on-accent shadow-sm" : "text-ink hover:bg-raised");
  const sub = (on: boolean) => cx("mt-0.5 block truncate text-caption font-medium", on ? "text-on-accent" : "text-faint");
  const overrides = rows.filter((row) => row.layer !== null);

  return (
    <div data-testid="pad-rail" className="flex shrink-0 flex-col gap-1 overflow-y-auto border-line p-3 max-sm:max-h-44 max-sm:border-b sm:w-52 sm:border-r">
      {rows.map(({ layer, mode }) => {
        const on = layer === selected;
        if (layer === null) {
          return (
            <button key="default" type="button" data-testid="pad-row-default" aria-pressed={on} onClick={() => onSelect(null)} className={cx(rowClass(on), "cursor-pointer px-3 py-2.5 text-left text-body font-semibold")}>
              {term("pad.default")}
              <span className={sub(on)}>{overrides.length ? term("pad.defaultSubSome") : term("pad.defaultSub")}</span>
            </button>
          );
        }
        const name = layerName(layer);
        return (
          <div key={layer} className={cx(rowClass(on), "flex items-center")}>
            <button type="button" data-testid={`pad-row-${layer}`} aria-pressed={on} onClick={() => onSelect(layer)} className="min-w-0 flex-1 cursor-pointer px-3 py-2.5 text-left text-body font-semibold">
              <span className="block truncate">{name}</span>
              <span className={sub(on)}>{summary(mode)}</span>
            </button>
            <button
              type="button"
              data-testid={`pad-remove-${layer}`}
              title={term("pad.removeLayer", { layer: name })}
              aria-label={term("pad.removeLayer", { layer: name })}
              onClick={() => onRemove(layer)}
              className={cx(
                "mr-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded",
                on ? "text-on-accent hover:bg-hover" : "text-faint hover:bg-danger-dim/40 hover:text-danger",
              )}
            >
              <TrashIcon size={13} />
            </button>
          </div>
        );
      })}
      {addable.length > 0 && !noRoom && (
        <select
          data-testid="pad-add-layer"
          aria-label={term("pad.addLayer")}
          value=""
          onChange={(event) => onAdd(Number(event.target.value))}
          className="mt-1 w-full cursor-pointer rounded-lg border border-dashed border-line bg-well px-2.5 py-2 text-body font-semibold text-mute hover:text-ink"
        >
          <option value="" disabled>
            {term("pad.addLayer")}
          </option>
          {addable.map((layer) => (
            <option key={layer} value={layer}>
              {layerName(layer)}
            </option>
          ))}
        </select>
      )}
      {noRoom && <p className="mt-1 px-1 text-caption text-faint">{noRoom}</p>}
    </div>
  );
}
