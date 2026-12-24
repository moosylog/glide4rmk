// Properties → Room: how much more fits. The rows the keyboard has, counted
// from what you want (workbench/room.ts, model/room.ts): the nearly full ones
// first, then a few used ones, the rest folded. Show goes to where a row is
// changed.

import { comboIsEmpty } from "../../model/combos";
import { moreCharacters, roomGroups, type RoomRow, type RoomRowId } from "../../model/room";
import { useRoom } from "../shared/use-room";
import { openLights } from "../lighting/openLights";
import { Button, SectionLabel } from "../shared/kit";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { UsageBar } from "../shared/UsageBar";
import { cx } from "../shared/cx";
import { closeProperties } from "./store";

/** Where a row is changed. */
function useShow(): (id: RoomRowId) => void {
  const { state, dispatch } = useWorkbench();
  return (id) => {
    if (id === "keyLights" || id === "differentLights") return openLights(dispatch, "key");
    if (id === "rules") return openLights(dispatch, "status");
    closeProperties();
    if (id === "macroText" || id === "macros") dispatch({ type: "show", mode: "macros" });
    else if (id === "morse" || id === "forks") dispatch({ type: "show", mode: id });
    else if (id === "holdKeys" || id === "timings") dispatch({ type: "show", mode: "profiles" });
    else {
      dispatch({ type: "show", mode: "keymap" });
      const combo = state.want.combos.findIndex((one) => !comboIsEmpty(one));
      if (id === "combos" && combo !== -1) dispatch({ type: "select", selection: { type: "combo", index: combo } });
    }
  };
}

function Row({ row, onShow }: { row: RoomRow; onShow: () => void }) {
  const term = useTerms();
  const over = row.used > row.capacity;
  return (
    <div data-room-row={row.id} className="flex flex-col gap-1 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-body text-ink">{term(`room.${row.id}`)}</span>
        <span className={cx("shrink-0 text-body tnum", over ? "text-danger" : row.nearly ? "text-warn" : "text-mute")}>
          {term("room.used", { used: row.used, capacity: row.capacity })}
        </span>
      </div>
      <UsageBar used={row.used} capacity={row.capacity} tone={row.nearly ? "warn" : "accent"} />
      {row.id === "macroText" && <span className="text-small text-faint">{term("room.characters", { count: moreCharacters(row) })}</span>}
      {(row.nearly || row.unused > 0) && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-small text-faint">{row.unused > 0 ? term("room.unused", { count: row.unused }) : ""}</span>
          <Button variant="outline" className="px-2.5 py-1 text-small" aria-label={`${term("room.show")}: ${term(`room.${row.id}`)}`} onClick={onShow}>
            {term("room.show")}
          </Button>
        </div>
      )}
    </div>
  );
}

const LIST = "divide-y divide-line-soft rounded-xl border border-line bg-raised px-3 py-1";

export function RoomSection() {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const show = useShow();
  const { check, plenty, rest } = roomGroups(useRoom());
  const list = (rows: readonly RoomRow[]) => (
    <div className={LIST}>
      {rows.map((row) => (
        <Row key={row.id} row={row} onShow={() => show(row.id)} />
      ))}
    </div>
  );

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {check.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <SectionLabel>{term("room.check")}</SectionLabel>
          {list(check)}
        </section>
      )}
      {(plenty.length > 0 || rest.length > 0) && (
        <section className="flex flex-col gap-1.5">
          <SectionLabel>{term("room.plenty")}</SectionLabel>
          {plenty.length > 0 && list(plenty)}
          {rest.length > 0 && (
            <details className="rounded-xl border border-line bg-raised px-3 py-2">
              <summary className="cursor-pointer text-body font-semibold text-ink">{term("room.more", { count: rest.length })}</summary>
              <div className="divide-y divide-line-soft">
                {rest.map((row) => (
                  <Row key={row.id} row={row} onShow={() => show(row.id)} />
                ))}
              </div>
            </details>
          )}
        </section>
      )}
      <p className="text-small leading-relaxed text-faint">{term("room.free")}</p>
      {bundle.workspace?.limits && <p className="-mt-3 text-small leading-relaxed text-faint">{term(`limits.${bundle.workspace.limits}`)}</p>}
    </div>
  );
}
