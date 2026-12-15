// Drawing encoders and touchpads on the canvas. A touchpad is drawn as GLIDE
// draws it (ui/canvas.jsx, "is-touchpad"): the pad with its icon, its name, a
// summary and "click to configure"; the words come from ui/pointing/.

import type { Encoder } from "../../model/keyboard";
import type { PointingDeviceView } from "../../model/keyboard";

import type { EncoderDecor, PointingDeviceDecor } from "./decor";
import { CAP_DROP } from "./geometry";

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
}: {
  /** A pointing device the keyboard reports, or an add-on module the layout fits (its place id). */
  device: Omit<PointingDeviceView, "id"> & { id: number | string };
  decor: PointingDeviceDecor;
  interactive: boolean;
  onActivate?: (device: PointingDeviceView) => void;
}) {
  const activate = () => {
    if (typeof device.id === "number") onActivate?.({ ...device, id: device.id });
  };
  return (
    <g
      data-pointing-device-id={typeof device.id === "number" ? device.id : undefined}
      data-add-on={typeof device.id === "string" ? device.id : undefined}
      className={`key-group${interactive ? "" : " key-static"}`}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Edit ${device.label}` : device.label}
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
      <circle
        cx={device.x}
        cy={device.y + CAP_DROP}
        r={device.radius}
        fill="var(--color-cap-side)"
      />
      <circle
        cx={device.x}
        cy={device.y}
        r={device.radius}
        fill="var(--color-well)"
        stroke={decor.selected || decor.staged ? "var(--color-accent)" : "var(--color-cap-edge)"}
        strokeWidth={decor.selected || decor.staged ? 0.055 : 0.035}
        strokeDasharray={decor.staged && !decor.selected ? "0.12 0.08" : undefined}
      />
      <circle
        cx={device.x}
        cy={device.y}
        r={device.radius * 0.88}
        fill="none"
        stroke="var(--color-line-soft)"
        strokeWidth={0.025}
        pointerEvents="none"
      />
      {/* GLIDE's pad: its icon, its name, what it does on the open layer, and "click to configure". */}
      <g
        transform={`translate(${device.x - 0.13} ${device.y - 0.68}) scale(${0.26 / 24})`}
        fill="none"
        stroke={decor.selected ? "var(--color-accent)" : "var(--color-faint)"}
        strokeWidth={2}
        strokeLinecap="round"
        pointerEvents="none"
      >
        <rect x="3" y="4" width="18" height="14" rx="2" />
        <path d="M3 15h18" />
      </g>
      <text
        x={device.x}
        y={device.y - (decor.summary ? 0.24 : 0)}
        fontSize={0.15}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--color-mute)"
        fontFamily="var(--font-sans)"
        fontWeight={600}
        style={{ userSelect: "none", pointerEvents: "none" }}
      >
        {device.label}
      </text>
      {decor.summary && (
        <text
          data-pad-summary
          x={device.x}
          y={device.y + 0.06}
          fontSize={0.17}
          textAnchor="middle"
          dominantBaseline="central"
          fill={decor.selected ? "var(--color-accent)" : "var(--color-ink)"}
          fontFamily="var(--font-sans)"
          fontWeight={600}
          style={{ userSelect: "none", pointerEvents: "none" }}
        >
          {decor.summary}
        </text>
      )}
      {decor.hint && (
        <text
          x={device.x}
          y={device.y + 0.38}
          fontSize={0.12}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--color-faint)"
          fontFamily="var(--font-sans)"
          style={{ userSelect: "none", pointerEvents: "none" }}
        >
          {decor.hint}
        </text>
      )}
      {decor.selected && (
        <circle
          cx={device.x}
          cy={device.y}
          r={device.radius + 0.1}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={0.045}
        />
      )}
    </g>
  );
}
