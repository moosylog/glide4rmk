// Drawing encoders and touchpads on the canvas. A touchpad is a round keycap,
// as GLIDE draws it (ui/canvas.jsx, "is-touchpad"), with what it does inside it
// (ui/shared/canvas/PadLegend.tsx); an add-on module not yet reported, its icon and name.

import type { Encoder } from "../../../model/keyboard";
import type { PointingDeviceView } from "../../../model/keyboard";

import type { EncoderDecor, PointingDeviceDecor } from "./decor";
import { CAP_DROP, CAP_GRADIENT, CAP_RELIEF, CAP_SHADOW } from "./geometry";
import { PadLegend } from "./PadLegend";
import { PadIconPaths } from "./PadIcon";

export function EncoderShape({
  enc,
  decor,
  interactive,
  onPointerDown,
}: {
  enc: Encoder;
  decor: EncoderDecor;
  interactive: boolean;
  onPointerDown?: (enc: Encoder) => void;
}) {
  const ticks = Array.from({ length: 12 }, (_, i) => (i * 360) / 12);
  return (
    <g
      className={`key-group${interactive ? "" : " key-static"}`}
      onPointerDown={interactive ? () => onPointerDown?.(enc) : undefined}
    >
      <circle
        cx={enc.x}
        cy={enc.y + CAP_DROP}
        r={0.42}
        fill="var(--color-cap-side)"
      />
      <circle
        cx={enc.x}
        cy={enc.y}
        r={0.42}
        fill="var(--color-cap)"
        stroke={
          decor.staged
              ? "var(--color-accent-deep)"
              : "var(--color-cap-edge)"
        }
        strokeWidth={decor.staged ? 0.05 : 0.028}
        strokeDasharray={decor.staged ? "0.1 0.07" : undefined}
      />
      {ticks.map((t) => (
        <line
          key={t}
          x1={enc.x + 0.31 * Math.cos((t * Math.PI) / 180)}
          y1={enc.y + 0.31 * Math.sin((t * Math.PI) / 180)}
          x2={enc.x + 0.38 * Math.cos((t * Math.PI) / 180)}
          y2={enc.y + 0.38 * Math.sin((t * Math.PI) / 180)}
          stroke="var(--color-cap-edge)"
          strokeWidth={0.022}
        />
      ))}
      <text
        x={enc.x}
        y={enc.y}
        fontSize={0.2}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--color-mute)"
        style={{ userSelect: "none", pointerEvents: "none" }}
        fontFamily="var(--font-mono)"
      >
        {decor.label ?? `E${enc.id}`}
      </text>
      {decor.selected && (
        <>
          <circle
            cx={enc.x}
            cy={enc.y}
            r={0.52}
            fill="none"
            stroke="var(--color-accent)"
            strokeOpacity={0.22}
            strokeWidth={0.13}
          />
          <circle
            cx={enc.x}
            cy={enc.y}
            r={0.49}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={0.045}
          />
        </>
      )}
    </g>
  );
}

export function PointingDeviceShape({
  device,
  decor,
  interactive,
  onActivate,
  onAddOn,
}: {
  /** A pointing device the keyboard reports, or an add-on module the layout fits (its place id). */
  device: Omit<PointingDeviceView, "id"> & { id: number | string };
  decor: PointingDeviceDecor;
  interactive: boolean;
  onActivate?: (device: PointingDeviceView) => void;
  /** An add-on module (a string id) clicked. */
  onAddOn?: () => void;
}) {
  const activate = () => {
    if (typeof device.id === "number") onActivate?.({ ...device, id: device.id });
    else onAddOn?.();
  };
  const { aside, legend } = decor;
  const says = aside ?? legend?.summary;
  return (
    <g
      data-pointing-device-id={typeof device.id === "number" ? device.id : undefined}
      data-add-on={typeof device.id === "string" ? device.id : undefined}
      className={`key-group${interactive ? "" : " key-static"}`}
      role={interactive ? "button" : aside ? "img" : undefined}
      tabIndex={interactive ? 0 : undefined}
      opacity={aside ? 0.45 : undefined}
      aria-label={`${interactive ? "Edit " : ""}${device.label}${says && (interactive || aside) ? `: ${says}` : ""}`}
      onClick={interactive ? activate : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              activate();
            }
          : undefined
      }
    >
      <title>{says ? `${device.label}: ${says}${interactive && legend ? ` · ${legend.hint}` : ""}` : device.label}</title>
      {/* A round keycap, as GLIDE draws the Go60's pads: the keys' gradient, relief and shadow. */}
      <circle cx={device.x} cy={device.y + CAP_DROP} r={device.radius} fill="var(--color-cap-side)" />
      <g className="key-lift">
        <circle className="key-cap" cx={device.x} cy={device.y} r={device.radius} fill={`url(#${CAP_GRADIENT})`} filter={`url(#${CAP_SHADOW})`} />
        <circle cx={device.x} cy={device.y} r={device.radius} fill={`url(#${CAP_RELIEF})`} pointerEvents="none" />
        <circle
          className="key-edge"
          cx={device.x}
          cy={device.y}
          r={device.radius - 0.012}
          fill="none"
          stroke={decor.selected || decor.staged ? "var(--color-accent)" : "var(--color-cap-edge)"}
          strokeWidth={decor.selected || decor.staged ? 0.05 : 0.024}
          strokeDasharray={decor.staged && !decor.selected ? "0.12 0.08" : undefined}
        />
        {decor.legend ? (
          <PadLegend x={device.x} y={device.y} radius={device.radius} legend={decor.legend} selected={!!decor.selected} />
        ) : (
          <>
            <svg x={device.x - 0.2} y={device.y - 0.32} width={0.4} height={0.4} viewBox="0 0 24 24" fill="none" stroke="var(--color-cap-ink-dim)" strokeWidth={2} strokeLinecap="round" pointerEvents="none">
              <PadIconPaths />
            </svg>
            <text x={device.x} y={device.y + 0.18} fontSize={0.15} textAnchor="middle" dominantBaseline="central" fill="var(--color-cap-ink-dim)" fontFamily="var(--font-sans)" fontWeight={600} style={{ userSelect: "none", pointerEvents: "none" }}>
              {device.label}
            </text>
          </>
        )}
      </g>
      {decor.selected && <circle cx={device.x} cy={device.y} r={device.radius + 0.1} fill="none" stroke="var(--color-accent)" strokeWidth={0.045} />}
    </g>
  );
}
