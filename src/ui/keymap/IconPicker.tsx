// The Appearance tab's icon picker, as GLIDE's: every picture by set, with a
// search, each in the key's own colors. "No icon" and a picture both call onPick.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cx } from "../shared/cx";
import { Picture } from "../shared/keyface/Picture";
import { pictureSets } from "../shared/keyface/pictures";
import { RemoveIcon } from "../shared/appearanceIcons";

export function IconPicker({
  current,
  color,
  background,
  onPick,
  onClose,
}: {
  current?: string;
  color?: string;
  background?: string;
  onPick: (icon: string | null) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  useEffect(() => {
    // Before the board's own Escape, which would deselect the key.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [onClose]);
  const sets = pictureSets(query);

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-well/80 p-4 backdrop-blur-md max-sm:p-0" onPointerDown={onClose}>
      <div
        role="dialog"
        aria-label="Choose an icon"
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-line-strong bg-panel shadow-2xl max-sm:h-full max-sm:max-h-full max-sm:rounded-none"
      >
        <div className="flex items-center gap-3 border-b border-line-strong p-4">
          <span className="shrink-0 text-ui font-semibold text-ink">Choose an icon</span>
          <input
            autoFocus
            type="search"
            aria-label="Search icons"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search, for example arrow or game"
            className="min-w-0 flex-1 rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-body text-ink outline-none focus:border-accent"
          />
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-mute hover:bg-hover hover:text-ink">
            <RemoveIcon size={16} />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
          <button
            type="button"
            onClick={() => onPick(null)}
            className={cx("cursor-pointer self-start rounded-lg border px-3 py-1.5 text-body font-semibold", current ? "border-line-strong text-mute hover:text-ink" : "border-accent text-ink")}
          >
            No icon
          </button>
          {sets.map((set) => (
            <div key={set.name} className="flex flex-col gap-2">
              <div className="text-small font-semibold tracking-widest text-mute uppercase">
                {set.name} <span className="font-normal normal-case">({set.ids.length})</span>
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2">
                {set.ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    title={id}
                    aria-label={id}
                    aria-pressed={id === current}
                    onClick={() => onPick(id)}
                    style={{ background, color }}
                    className={cx(
                      "flex h-11 cursor-pointer items-center justify-center rounded-lg border p-2.5 transition-transform hover:scale-110",
                      !background && "bg-raised text-ink",
                      id === current ? "border-accent ring-2 ring-accent" : "border-line-strong hover:border-accent",
                    )}
                  >
                    <Picture name={id} />
                  </button>
                ))}
              </div>
            </div>
          ))}
          {sets.length === 0 && <div className="text-body text-mute">No icon matches "{query}".</div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
