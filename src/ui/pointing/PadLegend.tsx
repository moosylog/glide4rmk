// What a touchpad does, drawn inside the pad on the canvas as GLIDE draws it
// (its TouchpadLegend): the mode's icon, its word, and under it the mouse with
// the button the pad uses lit, or arrow keys for a pad that presses keys. A
// pencil at the bottom says it can be changed, always, so a touch screen shows
// it too. The whole sentence, and "click to configure", are its tooltip.
// In SVG units around the pad's centre (shared/canvas/devices.tsx).

import type { PadLegendView } from "../shared/canvas/decor";
import { ModeIconPaths } from "./ModeIcon";
import { MOUSE_VIEWBOX, MouseParts } from "./MouseDrawing";
import { PadIconPaths } from "./PadIcon";

const TEXT = { textAnchor: "middle", dominantBaseline: "central", fontFamily: "var(--font-sans)", style: { userSelect: "none" as const, pointerEvents: "none" as const } } as const;

/** Four small keys in a cross: the pad presses keys. */
function ArrowKeys({ x, y, size }: { x: number; y: number; size: number }) {
  const key = size / 3.4;
  const at = (dx: number, dy: number) => (
    <rect key={`${dx},${dy}`} x={x + dx * key * 1.15 - key / 2} y={y + dy * key * 1.15 - key / 2} width={key} height={key} rx={key * 0.2} />
  );
  return <g fill="none" stroke="currentColor" strokeWidth={0.018}>{[at(0, -1), at(-1, 0), at(1, 0), at(0, 1)]}</g>;
}

export function PadLegend({ x, y, radius, legend, selected }: { x: number; y: number; radius: number; legend: PadLegendView; selected: boolean }) {
  const icon = radius * 0.5;
  const tap = legend.kind !== null && (legend.button !== null || legend.keys);
  const top = tap ? y - radius * 0.42 : y - radius * 0.22;
  const ink = selected ? "var(--color-accent)" : "var(--color-cap-ink)";
  return (
    <g pointerEvents="none" style={{ color: ink }} data-pad-legend={legend.kind ?? "unread"}>
      <svg x={x - icon / 2} y={top - icon / 2} width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {legend.kind ? <ModeIconPaths kind={legend.kind} /> : <PadIconPaths />}
      </svg>
      <text x={x} y={top + icon * 0.85} fontSize={radius * 0.22} fontWeight={600} fill={ink} {...TEXT}>
        {legend.word}
      </text>
      {tap && legend.button !== null && legend.button !== "none" && (
        <svg x={x - radius * 0.14} y={y + radius * 0.19} width={radius * 0.28} height={radius * 0.42} viewBox={MOUSE_VIEWBOX} className="pad-mouse">
          <MouseParts selected={legend.button} />
        </svg>
      )}
      {tap && legend.keys && <ArrowKeys x={x} y={y + radius * 0.38} size={radius * 0.42} />}
      <svg className="pad-edit" x={x - radius * 0.1} y={y + radius * 0.68} width={radius * 0.2} height={radius * 0.2} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4" />
      </svg>
    </g>
  );
}
