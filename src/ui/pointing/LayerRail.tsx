// The pointing window's left rail, as GLIDE's: the default ("Every layer", or
// "Other layers" once some differ), then one row for each layer where the
// device does something else, each with remove, and "+ Add layer…" listing
// only the layers without one. Each row has its mode's icon.

import type { PointingMode } from "../../model/action-types";
import { TrashIcon } from "../shared/icons";
import { cx } from "../shared/cx";
import { pointingRowKind } from "../../model/pointing-settings";
import { useInfo } from "./Info";
import { ModeIcon } from "../shared/canvas/ModeIcon";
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
  const about = useInfo(term("pad.aboutLayers"), term("pad.layersSay"));
  const rowClass = (on: boolean) => cx("rounded-lg transition-colors duration-120", on ? "bg-accent-fill text-on-accent shadow-sm" : "text-ink hover:bg-raised");
  const sub = (on: boolean) => cx("block truncate text-caption font-medium", on ? "text-on-accent" : "text-faint");
  const overrides = rows.filter((row) => row.layer !== null);

  return (
    <div data-testid="pad-rail" className="flex shrink-0 flex-col gap-1 border-line p-3 max-sm:border-b sm:w-52 sm:overflow-y-auto sm:border-r">
      {rows.map(({ layer, mode }) => {
        const on = layer === selected;
        if (layer === null) {
          return (
            <button key="default" type="button" data-testid="pad-row-default" aria-pressed={on} onClick={() => onSelect(null)} title={summary(mode)} className={cx(rowClass(on), "flex cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-body font-semibold")}>
              <ModeIcon kind={pointingRowKind(mode)} className="size-4 shrink-0" />
              {overrides.length ? term("pad.default") : term("pad.defaultAll")}
            </button>
          );
        }
        const name = layerName(layer);
        return (
          <div key={layer} className={cx(rowClass(on), "flex items-center")}>
            <button type="button" data-testid={`pad-row-${layer}`} aria-pressed={on} onClick={() => onSelect(layer)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-2 text-left text-body font-semibold">
              <ModeIcon kind={pointingRowKind(mode)} className="size-4 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate">{name}</span>
                <span className={sub(on)}>{summary(mode)}</span>
              </span>
            </button>
            <button
              type="button"
              data-testid={`pad-remove-${layer}`}
              title={term("pad.removeLayer", { layer: name })}
              aria-label={term("pad.removeLayer", { layer: name })}
              onClick={() => onRemove(layer)}
              className={cx(
                "mr-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded",
                on ? "text-on-accent hover:bg-hover" : "text-faint hover:bg-danger-dim/40 hover:text-danger",
              )}
            >
              <TrashIcon size={13} />
            </button>
          </div>
        );
      })}
      <div className="mt-1 flex items-center gap-1">
      {addable.length > 0 && !noRoom && (
        <select
          data-testid="pad-add-layer"
          aria-label={term("pad.addLayer")}
          value=""
          onChange={(event) => onAdd(Number(event.target.value))}
          className="min-w-0 flex-1 cursor-pointer rounded-lg border border-dashed border-line bg-well px-2.5 py-2 text-body font-semibold text-mute hover:text-ink"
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
        <span className="ml-auto">{about.button}</span>
      </div>
      {about.note}
      {noRoom && <p className="mt-1 px-1 text-caption text-faint">{noRoom}</p>}
    </div>
  );
}
