// The pointing window holds the keyboard while it is open: focus moves into it,
// Tab stays inside, and closing puts focus back on what opened it.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

const FOCUSABLE = 'button, input, select, textarea, [tabindex="0"]';

export function useDialogFocus() {
  const ref = useRef<HTMLDivElement>(null);
  // Read while first rendering: nothing inside has taken the focus yet.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  useEffect(() => {
    ref.current?.focus();
    return () => {
      if (opener?.isConnected) opener.focus?.();
    };
  }, [opener]);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => !item.matches(":disabled") && !item.closest("[hidden]"));
    const edge = event.shiftKey ? items[0] : items.at(-1);
    const active = document.activeElement;
    if (active !== edge && active !== ref.current) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0])?.focus();
  };
  return { ref, tabIndex: -1, onKeyDown };
}
