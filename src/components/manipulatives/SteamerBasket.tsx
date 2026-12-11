import { NEUTRAL } from '../../design/palette';
import { STEAMER } from './colors';
import { DEFAULT_UNIT, frameStroke, pitchOf, r2, svgA11y } from './geometry';

// SteamerBasket — 小籠包 in a round bamboo steamer, seen from above: a
// Taiwanese ten-frame. One basket of 小籠包 is ten, so "one basket = 10".
// Construction (p = pitch, the same cell as TenFrame):
//   dumplings sit on a 2×5 grid of cells (fill: top row left→right, then
//   the bottom row) — exactly the TenFrame layout, so 7 dumplings look like
//   a ten-frame showing 7.
//   dumplings are packed (0.9p) and the two rows sit 1.12p apart, so the
//   two fives separate a little; floor radius 2.75p; bamboo wall 0.34p
//   an empty place is a DASHED circle on the floor (dashed = empty place,
//   the same cue as a ghost unit); a dumpling (white, solid rim) covers it.
//   dumpling: dough disc (rim 3.9:1 on the floor) + 6 swirling pleats and a
//   small top knot — read as 小籠包 at 20 px and up.
// SteamerStack: side view of n full baskets + lid — a ten you can't see
// inside, for unitizing ("3 baskets = 30").

export interface SteamerBasketProps {
  /** dumplings in the basket, 0–10 */
  count: number;
  /** dumpling diameter in CSS px (default 28) */
  unit?: number;
  title?: string;
  speak?: string;
  className?: string;
}

function Dumpling({ cx, cy, d, index }: { cx: number; cy: number; d: number; index: number }) {
  const rimW = Math.max(1.5, d * 0.08);
  const pleatW = Math.max(1, d * 0.045);
  const pleats = [];
  // nine fine pleats gather from the edge toward the knot on top
  for (let k = 0; k < 9; k++) {
    const t = (k * 2 * Math.PI) / 9 - Math.PI / 2;
    const sx = cx + Math.cos(t) * d * 0.42;
    const sy = cy + Math.sin(t) * d * 0.42;
    const qx = cx + Math.cos(t + 0.3) * d * 0.3;
    const qy = cy + Math.sin(t + 0.3) * d * 0.3;
    const ex = cx + Math.cos(t + 0.62) * d * 0.17;
    const ey = cy + Math.sin(t + 0.62) * d * 0.17;
    pleats.push(<path key={k} d={`M${r2(sx)} ${r2(sy)}Q${r2(qx)} ${r2(qy)} ${r2(ex)} ${r2(ey)}`} fill="none" stroke={STEAMER.pleat} strokeWidth={r2(pleatW)} strokeLinecap="round" />);
  }
  return (
    <g data-dumpling="" data-index={index}>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(d / 2 - rimW / 2)} fill={STEAMER.dumpling} stroke={STEAMER.dumplingRim} strokeWidth={r2(rimW)} />
      {pleats}
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(d * 0.1)} fill={STEAMER.pleat} />
    </g>
  );
}

/** Rows of five sit 1.12 pitch apart: a sliver of air between the two fives. */
const ROW_STEP = 1.12;

export function steamerGeometry(unit: number) {
  const p = pitchOf(unit);
  // dumplings are packed (0.9 pitch wide, like real 小籠包 in a basket) on
  // the same cell grid as a TenFrame
  const dd = 0.9 * p;
  const floorR = 2.75 * p;
  const wall = 0.34 * p;
  const W = frameStroke(p);
  const R = floorR + wall;
  const size = 2 * R + W + 2;
  return { p, dd, floorR, wall, W, R, size };
}

/** Cell centre for dumpling i (0–9), relative to the basket centre. */
export function steamerCell(i: number, p: number) {
  return { x: ((i % 5) - 2) * p, y: (Math.floor(i / 5) - 0.5) * ROW_STEP * p };
}

export function SteamerBasketShape({ count, unit, cx, cy }: { count: number; unit: number; cx: number; cy: number }) {
  const { p, dd, floorR, W, R } = steamerGeometry(unit);
  const n = Math.max(0, Math.min(10, Math.round(count)));
  // bamboo slats on the floor: horizontal chords (no clip paths needed)
  const slats = [];
  for (let y = -floorR + p * 0.45; y < floorR - p * 0.2; y += p * 0.45) {
    const half = Math.sqrt(floorR * floorR - y * y) - 1;
    slats.push(<line key={y} x1={r2(cx - half)} y1={r2(cy + y)} x2={r2(cx + half)} y2={r2(cy + y)} stroke={STEAMER.slat} strokeWidth={1.25} />);
  }
  const linerR = dd / 2 - 1;
  return (
    <g data-steamer={n}>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(R)} fill={STEAMER.bamboo} stroke={STEAMER.bambooRim} strokeWidth={r2(W)} />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2((R + floorR) / 2)} fill="none" stroke={STEAMER.slat} strokeWidth={1.25} />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(floorR)} fill={STEAMER.floor} stroke={STEAMER.bambooRim} strokeWidth={r2(W * 0.6)} />
      {slats}
      {Array.from({ length: 10 }, (_, i) => {
        const c = steamerCell(i, p);
        return (
          <circle
            key={`l${i}`}
            data-liner=""
            cx={r2(cx + c.x)}
            cy={r2(cy + c.y)}
            r={r2(linerR)}
            fill="none"
            stroke={STEAMER.bambooRim}
            strokeWidth={r2(Math.max(1.5, unit * 0.07))}
            pathLength={24}
            strokeDasharray="1 1"
            strokeLinecap="round"
          />
        );
      })}
      {Array.from({ length: n }, (_, i) => {
        const c = steamerCell(i, p);
        return <Dumpling key={i} index={i} cx={cx + c.x} cy={cy + c.y} d={dd} />;
      })}
    </g>
  );
}

/** A round steamer holding 0–10 小籠包 in ten-frame order. */
export function SteamerBasket({ count, unit = DEFAULT_UNIT, title, speak, className }: SteamerBasketProps) {
  const { size } = steamerGeometry(unit);
  const s = r2(size);
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} className={className} {...svgA11y(title, speak)}>
      <SteamerBasketShape count={count} unit={unit} cx={size / 2} cy={size / 2} />
    </svg>
  );
}

export interface SteamerStackProps {
  /** number of full baskets (each is ten) */
  stack: number;
  /** same unit as SteamerBasket, so the stack is as wide as a basket */
  unit?: number;
  /** draw the lid on top (default true) */
  lid?: boolean;
  title?: string;
  speak?: string;
  className?: string;
}

/** Side view: full baskets stacked, lid on top. Each tier is one ten.
 *  Tier: 1.4p tall wall (a real steamer is about 1:4 high to wide) with one
 *  binding strip; lid: a band plus a shallow woven dome. */
export function SteamerStack({ stack, unit = DEFAULT_UNIT, lid = true, title, speak, className }: SteamerStackProps) {
  const { p, R, W } = steamerGeometry(unit);
  const n = Math.max(0, Math.round(stack));
  const width = 2 * R;
  const tierH = 1.4 * p;
  const bandH = 0.42 * p;
  const domeH = 0.5 * p;
  const m = W / 2 + 1;
  const shadowH = 0.36 * p;
  const height = n * tierH + (lid ? bandH + domeH : 0) + shadowH / 2 + m * 2;
  const x0 = m;
  const bottom = height - m - shadowH / 2;
  const rx = r2(p * 0.12);
  const top = bottom - n * tierH;
  const vb = `0 0 ${r2(width + m * 2)} ${r2(height)}`;
  return (
    <svg width={r2(width + m * 2)} height={r2(height)} viewBox={vb} className={className} data-stack={n} {...svgA11y(title, speak)}>
      <ellipse cx={r2(x0 + width / 2)} cy={r2(bottom)} rx={r2(width * 0.54)} ry={r2(shadowH / 2)} fill={NEUTRAL.shadow} />
      {Array.from({ length: n }, (_, i) => {
        const y = bottom - (i + 1) * tierH;
        return (
          <g key={i} data-tier="">
            <rect x={r2(x0)} y={r2(y)} width={r2(width)} height={r2(tierH)} rx={rx} fill={STEAMER.bamboo} />
            <rect x={r2(x0)} y={r2(y + tierH * 0.3)} width={r2(width)} height={r2(tierH * 0.24)} fill={STEAMER.band} />
            <rect x={r2(x0)} y={r2(y)} width={r2(width)} height={r2(tierH)} rx={rx} fill="none" stroke={STEAMER.bambooRim} strokeWidth={r2(W)} />
          </g>
        );
      })}
      {lid && (
        <g data-lid="">
          <path
            d={`M${r2(x0 + p * 0.2)} ${r2(top - bandH)}Q${r2(x0 + width / 2)} ${r2(top - bandH - domeH * 2)} ${r2(x0 + width - p * 0.2)} ${r2(top - bandH)}Z`}
            fill={STEAMER.floor}
            stroke={STEAMER.bambooRim}
            strokeWidth={r2(W)}
            strokeLinejoin="round"
          />
          <rect x={r2(x0)} y={r2(top - bandH)} width={r2(width)} height={r2(bandH)} rx={rx} fill={STEAMER.bamboo} stroke={STEAMER.bambooRim} strokeWidth={r2(W)} />
        </g>
      )}
    </svg>
  );
}
