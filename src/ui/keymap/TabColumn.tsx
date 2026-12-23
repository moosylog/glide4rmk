// The box of the editor's tabs. As a column (a wide screen, the panel below the
// keyboard) it shows no scrollbar: where the panel is lower than the tabs, a
// triangle at the top or the bottom says there are more and moves to them.
// Stacked, the tabs are rows and this box only holds them.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../kit";
import { WideTriangleIcon } from "../icons";
import { reportTabColumnHeight } from "./tabColumnHeight";

export function TabColumn({ column, selected, className, listClassName, children }: {
  /** Whether the tabs may stand in a column (not with the editor beside). */
  column: boolean;
  /** The open tab, brought into sight when it changes. */
  selected: string;
  className: string;
  listClassName: string;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ over: false, up: false, down: false });
  const measure = useCallback(() => {
    const box = list.current;
    if (!box) return;
    const up = box.scrollTop > 1;
    const down = box.scrollTop + box.clientHeight < box.scrollHeight - 1;
    const first = box.firstElementChild;
    const last = box.lastElementChild;
    if (column && first && last) {
      // The tabs, the list's padding around them and the panel's top line.
      const { paddingTop, paddingBottom, flexDirection } = getComputedStyle(box);
      const tabs = last.getBoundingClientRect().bottom - first.getBoundingClientRect().top;
      if (flexDirection === "column" && tabs > 0) reportTabColumnHeight(tabs + parseFloat(paddingTop) + parseFloat(paddingBottom) + 1);
    }
    // Against the whole box, triangles included: they go again when the panel grows to fit.
    const over = box.scrollHeight > (box.parentElement ?? box).clientHeight + 1;
    setMore((now) => (now.over === over && now.up === up && now.down === down ? now : { over, up, down }));
  }, [column]);

  useEffect(() => {
    measure();
  });
  useEffect(() => {
    const box = list.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    // The groups too: a font that arrives late makes them taller.
    for (const each of [box, ...box.children]) watch.observe(each);
    return () => watch.disconnect();
  }, [measure]);
  // Only the list moves: scrollIntoView would move the page too. Again once the
  // triangles are there, as they take some of the list's height.
  useEffect(() => {
    const box = list.current;
    const tab = box?.querySelector('[aria-selected="true"]');
    if (!box || !tab) return;
    const [outer, inner] = [box.getBoundingClientRect(), tab.getBoundingClientRect()];
    if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom;
    else if (inner.top < outer.top) box.scrollTop -= outer.top - inner.top;
  }, [selected, more.over]);

  // Both take their room while the tabs do not fit, so the list's height holds
  // as you move; the one with nothing more that way is not seen.
  const arrow = (up: boolean) =>
    column &&
    more.over && (
      <button
        type="button"
        aria-label={up ? "Scroll the tabs up" : "Scroll the tabs down"}
        onClick={() => list.current?.scrollBy({ top: (up ? -1 : 1) * (list.current.clientHeight / 2), behavior: "smooth" })}
        className={cx(
          "hidden h-7 w-full shrink-0 cursor-pointer items-center justify-center text-mute hover:bg-hover hover:text-ink lg:flex",
          !(up ? more.up : more.down) && "invisible",
        )}
      >
        <WideTriangleIcon up={up} />
      </button>
    );

  return (
    <div className={className}>
      {arrow(true)}
      <div ref={list} role="tablist" onScroll={measure} className={listClassName}>
        {children}
      </div>
      {arrow(false)}
    </div>
  );
}
