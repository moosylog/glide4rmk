// GLIDE's mouse, seen from above (GLIDE's ui/touchpadModal.jsx): the picture
// for any pointing device, since each acts as a mouse to the computer. The
// button in use lights up in the accent colour. Big and clickable in the
// window's button choice, moving in the mode's picture (PadDemo.tsx), small
// inside the pad on the canvas. The thumb buttons and wheel are drawn wider
// than GLIDE's, so they are easier to see and hit. Styles: `.mouse-*` in
// src/index.css.

import type { MouseButton } from "../../../model/pointing-settings";

const BODY = "M80 8 C130 8 150 50 150 112 L150 160 C150 212 120 234 80 234 C40 234 10 212 10 160 L10 112 C10 50 30 8 80 8 Z";
const PARTS: Record<MouseButton, string> = {
  left: "M78 12 C38 14 16 50 14 104 L78 104 Z",
  right: "M82 12 C122 14 144 50 146 104 L82 104 Z",
  middle: "M68 36 a12 12 0 0 1 24 0 v34 a12 12 0 0 1 -24 0 Z",
  forward: "M2 116 a12 12 0 0 1 24 0 v18 a12 12 0 0 1 -24 0 Z",
  back: "M2 166 a12 12 0 0 1 24 0 v18 a12 12 0 0 1 -24 0 Z",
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
