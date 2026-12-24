// A folded part of a Properties tab. Its content is drawn once it is first
// opened, so nothing in it reads the keyboard before that. A button rather
// than <details>: Chromium sizes a board (container units) inside an opened
// <details> to nothing.

import { useState, type ReactNode } from "react";
import { cx } from "../shared/cx";

export function Fold({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <div data-fold={id} className="rounded-xl border border-line bg-panel">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setOpened(true);
        }}
        className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left text-ui font-semibold text-ink"
      >
        <span aria-hidden className="text-small text-mute">{open ? "▼" : "▶"}</span>
        {title}
      </button>
      {opened && <div className={cx("flex-col gap-3 px-3 pb-3", open ? "flex" : "hidden")}>{children}</div>}
    </div>
  );
}
