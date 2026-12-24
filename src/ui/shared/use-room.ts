// The rows of Properties → Room for the open workbench, and one of them where
// the person works (ui/shared/RoomWarning.tsx).

import type { RoomRow, RoomRowId } from "../../model/room";
import { roomOf } from "../../workbench/room";
import { useWorkbench } from "./state";
import { useCapabilities } from "./use-capabilities";

export function useRoom(): RoomRow[] {
  const { bundle, state } = useWorkbench();
  return roomOf(state, useCapabilities(), { layers: bundle.caps.num_layers, cols: bundle.caps.num_cols });
}

export function useRoomRow(id: RoomRowId): RoomRow | undefined {
  return useRoom().find((row) => row.id === id);
}
