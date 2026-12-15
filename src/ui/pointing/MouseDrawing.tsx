// GLIDE's mouse, seen from above (GLIDE's ui/touchpadModal.jsx): the button a
// touchpad uses lights up in the accent colour. Big and clickable in the
// window's button choice, small in each choice and inside the pad on the
// canvas. Styles: `.mouse-*` in src/index.css.

import type { MouseButton } from "../../model/pointing-settings";

const BODY = "M80 8 C130 8 150 50 150 112 L150 160 C150 212 120 234 80 234 C40 234 10 212 10 160 L10 112 C10 50 30 8 80 8 Z";
const PARTS: Record<MouseButton, string> = {
  left: "M78 12 C38 14 16 50 14 104 L78 104 Z",
  right: "M82 12 C122 14 144 50 146 104 L82 104 Z",
  middle: "M72 40 a8 8 0 0 1 16 0 v26 a8 8 0 0 1 -16 0 Z",
  forward: "M1 118 a7 7 0 0 1 14 0 v24 a7 7 0 0 1 -14 0 Z",
  back: "M1 156 a7 7 0 0 1 14 0 v24 a7 7 0 0 1 -14 0 Z",
};

/** The drawing's own size, for placing it inside another SVG. */
export const MOUSE_VIEWBOX = "0 0 160 240";

export function MouseParts({
  selected,
  hover,
  onPick,
  onHover,
  names,
}: {
  selected: MouseButton | "none" | null;
  hover?: MouseButton | null;
  onPick?: (button: MouseButton) => void;
  onHover?: (button: MouseButton | null) => void;
  names?: Record<MouseButton, string>;
}) {
  return (
    <>
      <path className="mouse-body" d={BODY} />
      {(Object.keys(PARTS) as MouseButton[]).map((part) => (
        <path
          key={part}
          d={PARTS[part]}
          data-part={part}
          className={`mouse-part${part === selected ? " is-selected" : ""}${part === hover ? " is-hover" : ""}`}
          onClick={onPick && (() => onPick(part))}
          onMouseEnter={onHover && (() => onHover(part))}
          onMouseLeave={onHover && (() => onHover(null))}
        >
          {names && <title>{names[part]}</title>}
        </path>
      ))}
      {/* The outline on top: a lit button never covers it. */}
      <path className="mouse-outline" d={BODY} />
    </>
  );
}

export function MouseDrawing({ className, ...parts }: Parameters<typeof MouseParts>[0] & { className?: string }) {
  return (
    <svg viewBox={MOUSE_VIEWBOX} className={className} aria-hidden="true">
      <MouseParts {...parts} />
    </svg>
  );
}
