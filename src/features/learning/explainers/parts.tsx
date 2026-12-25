import type { CSSProperties } from 'react';
import { FROG as FROG_PALETTE, NEUTRAL } from '../../../design/palette';

import { BALL_EDGE } from '../../../components/math/Item';

// Shared pieces for explainer pictures (not an explainer itself: the registry
// only collects *.explainer.tsx).

/** --step for the ex-* animation building blocks, plus optional --dx/--dy. */
export const step = (n: number, move?: { dx?: number; dy?: number }) =>
  ({
    '--step': n,
    ...(move?.dx !== undefined ? { '--dx': `${move.dx}px` } : {}),
    ...(move?.dy !== undefined ? { '--dy': `${move.dy}px` } : {}),
  }) as CSSProperties;

const FROG = FROG_PALETTE.body;
const DARK = FROG_PALETTE.deep;
const INK = NEUTRAL.ink;

/** A ball drawn inside an SVG scene: 'solid' for the first set, 'ring' (hollow
 *  with a dot) for the second, so the sets differ by more than colour. */
export function SvgBall({ cx, cy, r, ring = false }: { cx: number; cy: number; r: number; ring?: boolean }) {
  return ring ? (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={NEUTRAL.surface} stroke={DARK} strokeWidth={Math.max(2, r * 0.18)} />
      <circle cx={cx} cy={cy} r={Math.max(2, r * 0.26)} fill={DARK} />
    </g>
  ) : (
    <circle cx={cx} cy={cy} r={r} fill={FROG} stroke={BALL_EDGE} strokeWidth={Math.max(1.5, r * 0.12)} />
  );
}

/** A straight pairing line that draws itself in (needs the ex-draw block). */
export function PairLine({ x1, y1, x2, y2, n }: { x1: number; y1: number; x2: number; y2: number; n: number }) {
  return <path className="ex-draw" style={step(n)} d={`M${x1} ${y1} L${x2} ${y2}`} pathLength={1} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />;
}

/** A dashed ring drawn around something once, to point at it without flashing. */
export function MarkRing({ cx, cy, r, n = 0 }: { cx: number; cy: number; r: number; n?: number }) {
  return (
    <circle className="ex-fade" style={step(n)} cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="7 6" />
  );
}

/** A number written into an SVG scene (the number face, like other numerals). */
export function SvgNum({ x, y, children, n = 0, size = 30 }: { x: number; y: number; children: number | string; n?: number; size?: number }) {
  return (
    <text className="ex-pop num" style={step(n)} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={800} fill={INK}>
      {children}
    </text>
  );
}
