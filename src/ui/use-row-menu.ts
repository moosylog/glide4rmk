// A row menu's place and the gestures that open it (RowMenu.tsx draws it).

import { useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";

export const LONG_PRESS_MS = 500;

/** Where a row menu is open, and the handlers that open it: right-click, a
 *  long press on touch, or a ⋮ button (`openFrom`). */
export function useRowMenu<Id>() {
  const [at, setAt] = useState<{ x: number; y: number; id: Id } | null>(null);
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const cancelPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  const rowProps = (id: Id) => ({
    onContextMenu: (event: ReactMouseEvent) => {
      event.preventDefault();
      cancelPress();
      setAt({ x: event.clientX, y: event.clientY, id });
    },
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.pointerType !== "touch") return;
      const { clientX: x, clientY: y } = event;
      cancelPress();
      press.current = { timer: setTimeout(() => setAt({ x, y, id }), LONG_PRESS_MS), x, y };
    },
    // a scroll, not a press
    onPointerMove: (event: ReactPointerEvent) => {
      if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > 8) {
        cancelPress();
      }
    },
    onPointerUp: cancelPress,
    onPointerLeave: cancelPress,
  });
  const openFrom = (event: ReactMouseEvent<HTMLElement>, id: Id) => {
    event.stopPropagation();
    const box = event.currentTarget.getBoundingClientRect();
    setAt({ x: box.left, y: box.bottom + 4, id });
  };
  return { at, openFor: at?.id ?? null, rowProps, openFrom, close: () => setAt(null) };
}
