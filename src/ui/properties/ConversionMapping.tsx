// Properties → Details → Key mapping (todo 33): where each key
// lands when the layout is converted to the other MoErgo board. The built-in
// map is the start; each key can be sent to another place or left out, and the
// result is kept in this browser (ui/shared/board-mapping.ts) for the next conversion.

import { useState } from "react";
import { at, boardModelOf, moergoBoardOf, parsePosition, transferMap } from "../../model/boards/transfer";
import { sameMapping, withKeyMoved, type KeyMapping } from "../../model/boards/transfer-edits";
import { keepMapping, keptMapping } from "../shared/board-mapping";
import { Button } from "../shared/kit";
import { useWorkbench } from "../shared/state";

const OPEN = "Left out";
const SELECT = "min-w-0 cursor-pointer rounded-lg border border-line bg-raised px-2 py-1 text-body text-ink hover:border-line-strong";

const byPosition = (a: string, b: string) => {
  const [rowA, colA] = [parsePosition(a).row, parsePosition(a).col];
  const [rowB, colB] = [parsePosition(b).row, parsePosition(b).col];
  return rowA - rowB || colA - colB;
};

export function ConversionMapping({ label }: { label: string }) {
  const { bundle } = useWorkbench();
  const from = moergoBoardOf(bundle.boardProfile?.id);
  const to = moergoBoardOf(bundle.boardProfile?.documents?.migrationTarget?.id);
  const [mapping, setMapping] = useState<KeyMapping | null>(() => (from && to ? (keptMapping(from, to) ?? transferMap(from)) : null));
  if (!from || !to || !mapping) return null;

  const source = boardModelOf(from);
  const target = boardModelOf(to);
  const builtIn = transferMap(from);
  const custom = !sameMapping(mapping, builtIn);
  const change = (next: KeyMapping) => {
    setMapping(next);
    keepMapping(from, to, next);
  };
  const named = (model: typeof source, place: string) => `${model.physical.get(place)} (row ${parsePosition(place).row + 1}, column ${parsePosition(place).col + 1})`;
  const places = [...target.physical.keys()].sort(byPosition);
  const keys = [...source.physical.keys()].sort(byPosition);

  return (
    <details className="mt-2 rounded-xl border border-line bg-raised px-3 py-2">
      <summary className="cursor-pointer text-body font-semibold text-ink">
        Key mapping{custom ? " (yours)" : ""}
      </summary>
      <p className={`${label} !mt-2 font-normal text-faint`}>
        Where each {source.name} key goes on the {target.name}. A place holds one key: choosing one that another key holds leaves that key out.
        Kept in this browser for the next conversion.
      </p>
      <div className="flex flex-col gap-1">
        {keys.map((key) => {
          const place = mapping.get(key);
          return (
            <div key={key} className="flex items-center justify-between gap-3">
              <label htmlFor={`map-${key}`} className="min-w-0 text-body text-mute">
                {named(source, key)}
              </label>
              <select
                id={`map-${key}`}
                value={place ? at(place) : ""}
                onChange={(event) => change(withKeyMoved(mapping, key, event.target.value || null))}
                className={SELECT}
              >
                <option value="">{OPEN}</option>
                {places.map((each) => (
                  <option key={each} value={each}>
                    {named(target, each)}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
      <div className="mt-2">
        <Button variant="outline" disabled={!custom} reason={custom ? undefined : "This is the built-in mapping"} onClick={() => change(builtIn)}>
          Use the built-in mapping
        </Button>
      </div>
    </details>
  );
}
