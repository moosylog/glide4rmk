// What a mode does, shown rather than said: a mouse, as any pointing device
// is to the computer, and beside it what happens on screen. The mouse and its
// result move together (`.pad-demo-*` in src/index.css); the frame it rests
// on, and the one "reduce motion" shows, already tells the story: where each
// came from (the dashed trail) and what moved. Directions follow the flips.
// The words for it are the picture's name and, on the (i), its sentence.

import type { CSSProperties, ReactNode } from "react";
import type { PointingModeKind } from "../../model/pointing";
import type { MouseButton } from "../../model/pointing-settings";
import { ModeIconPaths } from "../shared/canvas/ModeIcon";
import { MOUSE_VIEWBOX, MouseParts } from "../shared/canvas/MouseDrawing";

export interface DemoMode {
  kind: PointingModeKind;
  /** Whether the mode is reversed left–right (x) and up–down (y). */
  flips: { x: boolean; y: boolean };
  /** The button Drag or Press holds. */
  button?: MouseButton | "none" | null;
  /** Keypad's keys, as their keycaps read. */
  keys?: { up: string; down: string; left: string; right: string };
}

/** Where a moving part starts from, seen from where it rests. */
const from = (x: number, y: number) => ({ "--from-x": `${x}px`, "--from-y": `${y}px` }) as CSSProperties;

function Move({ x, y, delay, children }: { x: number; y: number; delay?: boolean; children: ReactNode }) {
  return (
    <g className={delay ? "pad-demo-move pad-demo-late" : "pad-demo-move"} style={from(x, y)}>
      {children}
    </g>
  );
}

function Trail({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <path d={`M${x1} ${y1}L${x2} ${y2}`} fill="none" stroke="var(--color-mute)" strokeWidth={2} strokeDasharray="3 4" strokeLinecap="round" />;
}

/** The mouse, resting where its movement ends, the button or wheel in use lit. */
function Mouse({ x, y, dx, dy, lit, children }: { x: number; y: number; dx: number; dy: number; lit?: MouseButton | "none" | null; children?: ReactNode }) {
  return (
    <>
      <Trail x1={x - dx} y1={y - dy} x2={x} y2={y} />
      <Move x={-dx} y={-dy}>
        <svg x={x - 18} y={y - 27} width={36} height={54} viewBox={MOUSE_VIEWBOX} className="pad-mouse" style={{ color: "var(--color-ink)" }}>
          <MouseParts selected={lit ?? "none"} />
        </svg>
        {children}
      </Move>
    </>
  );
}

function Pointer({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x - 3} ${y - 2}) scale(0.9)`} d="M5 3l6 16 2-7 7-2z" fill="var(--color-ink)" stroke="var(--color-ink)" strokeWidth={1.5} strokeLinejoin="round" />;
}

/** A thing being dragged: a small file. */
function Item({ x, y, ghost }: { x: number; y: number; ghost?: boolean }) {
  return <rect x={x - 9} y={y - 11} width={18} height={22} rx={3} fill={ghost ? "none" : "var(--color-raised)"} stroke={ghost ? "var(--color-faint)" : "var(--color-ink)"} strokeWidth={1.8} strokeDasharray={ghost ? "3 3" : undefined} />;
}

/** A tap: rings around where the finger touched. */
function Tap({ x, y }: { x: number; y: number }) {
  return (
    <g className="pad-demo-tap" fill="none" stroke="var(--color-accent)" strokeWidth={1.6}>
      <circle cx={x} cy={y} r={9} />
      <circle cx={x} cy={y} r={13} strokeOpacity={0.45} />
    </g>
  );
}

function scene({ kind, flips, keys, button }: DemoMode): ReactNode {
  const sx = flips.x ? -1 : 1;
  const sy = flips.y ? -1 : 1;
  if (kind === "Scroll") {
    return (
      <>
        <Mouse x={46} y={38} dx={0} dy={-22} lit="middle" />
        <svg x={112} y={10} width={82} height={76} viewBox="0 0 82 76">
          <Move x={0} y={26 * sy}>
            {[-20, -7, 6, 19, 32, 45, 58, 71, 84].map((y, i) => (
              <rect key={y} x={12} y={y} width={i % 3 === 0 ? 34 : 56} height={5} rx={2.5} fill={i % 3 === 0 ? "var(--color-ink)" : "var(--color-faint)"} />
            ))}
          </Move>
        </svg>
        <path transform={`translate(198 48) scale(1 ${sy})`} d="M0 16V-16M-5 -10l5-6 5 6" fill="none" stroke="var(--color-accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }
  if (kind === "Caret") {
    const at = flips.x ? 130 : 178;
    return (
      <>
        <Mouse x={62} y={48} dx={32} dy={0} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={121 + i * 17} y={40} width={11} height={16} rx={2} fill="var(--color-faint)" />
        ))}
        <Move x={flips.x ? 48 : -48} y={0}>
          <path d={`M${at} 32v32M${at - 5} 32h10M${at - 5} 64h10`} stroke="var(--color-accent)" strokeWidth={2.5} strokeLinecap="round" />
        </Move>
      </>
    );
  }
  if (kind === "Keypad") {
    const lit = flips.y ? "down" : "up";
    const at = { up: [153, 20], left: [125, 48], down: [153, 76], right: [181, 48] } as const;
    return (
      <>
        <Mouse x={46} y={36} dx={0} dy={-24} />
        {(Object.keys(at) as Array<keyof typeof at>).map((side) => (
          <g key={side} className={side === lit ? "pad-demo-lit" : undefined}>
            <rect x={at[side][0] - 13} y={at[side][1] - 12} width={26} height={24} rx={4} fill={side === lit ? "var(--color-accent-fill)" : "var(--color-raised)"} stroke="var(--color-line-strong)" />
            <text x={at[side][0]} y={at[side][1]} textAnchor="middle" dominantBaseline="central" fontSize={11} fontFamily="var(--font-mono)" fontWeight={600} fill={side === lit ? "var(--color-on-accent)" : "var(--color-ink)"}>
              {keys?.[side].slice(0, 3)}
            </text>
          </g>
        ))}
      </>
    );
  }
  if (kind === "Drag" || kind === "Press") {
    const x = 154 + 20 * sx;
    const y = 48 - 10 * sy;
    return (
      <>
        {kind === "Drag" && <Tap x={25} y={44} />}
        {/* Press holds the button all the way; Drag holds it after its click. */}
        <Mouse x={60} y={38} dx={28} dy={-18} lit={button ?? "left"} />
        <Item x={x - 40 * sx} y={y + 20 * sy} ghost />
        <Move x={-40 * sx} y={20 * sy}>
          <Item x={x} y={y} />
          <Pointer x={x + 2} y={y + 2} />
        </Move>
      </>
    );
  }
  // Cursor moves as far as the finger; Sniper a fraction of it, under a sight.
  const reach = kind === "Sniper" ? 0.3 : 1;
  const x = 154 + 20 * reach * sx;
  const y = 48 - 14 * reach * sy;
  return (
    <>
      <Mouse x={62} y={38} dx={30} dy={-20} />
      {kind === "Sniper" && (
        <svg x={x - 18} y={y - 18} width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="var(--color-faint)" strokeWidth={1.2}>
          <ModeIconPaths kind={kind} />
        </svg>
      )}
      <Trail x1={x - 40 * reach * sx} y1={y + 28 * reach * sy} x2={x} y2={y} />
      <Move x={-40 * reach * sx} y={28 * reach * sy}>
        <Pointer x={x} y={y} />
      </Move>
    </>
  );
}

export function PadDemo({ label, className, ...mode }: DemoMode & { label: string; className?: string }) {
  return (
    <svg data-testid="pad-demo" data-mode={mode.kind} viewBox="0 0 204 96" role="img" aria-label={label} className={className}>
      {/* The screen: what the computer shows. */}
      <rect x={108} y={6} width={90} height={84} rx={8} fill="var(--color-well)" stroke="var(--color-line)" strokeWidth={2} />
      {scene(mode)}
    </svg>
  );
}
