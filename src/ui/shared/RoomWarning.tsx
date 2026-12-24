// The line where something is made, once its table is nearly full or full
// (the same threshold as Properties → Room).

import type { RoomRowId } from "../../model/room";
import { cx } from "./cx";
import { useTerms } from "./terms";
import { useRoomRow } from "./use-room";

export function RoomWarning({ id }: { id: RoomRowId }) {
  const term = useTerms();
  const row = useRoomRow(id);
  if (!row?.nearly) return null;
  const full = row.used >= row.capacity;
  return (
    <p data-testid={`room-warning-${id}`} className={cx("px-1 text-small", row.used > row.capacity ? "text-danger" : "text-warn")}>
      {term(full ? "room.full" : "room.nearly", { used: row.used, capacity: row.capacity })}
    </p>
  );
}
