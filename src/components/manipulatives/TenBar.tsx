import { MATH } from '../../design/palette';
import { DEFAULT_UNIT, cellStroke, framePad, fiveStroke, frameStroke, pitchOf, r2, svgA11y } from './geometry';

// TenBar — one "ten" as a single lake-blue bar (MATH.ten, tenRim outline,
// 5.4:1 on white). Construction (p = pitch):
//   10 square cells of side p → the bar is exactly 10p × p, the same length
//   as a ten-strip of 10 units, so the bar visibly IS ten ones glued together.
//   Nine light cell lines (cellStroke) keep each one countable; the line
//   between cell 5 and 6 is the heaviest (fiveStroke) — the five inside every ten.
//   No five-GAP: a ten is one object, so the five is a line, not a split.
// Shape (a bar) + color (blue) together say "ten"; a "one" of place value is round and yellow.

export type BarOrientation = 'horizontal' | 'vertical';

export interface TenBarProps {
  orientation?: BarOrientation;
  /** unit (dot) diameter in CSS px; the bar's cell is 9/7 of it (default 28) */
  unit?: number;
  title?: string;
  speak?: string;
  className?: string;
}

/** The bar as an SVG group; (ox, oy) is the top-left of the cells. */
export function TenBarShape({ p, ox = 0, oy = 0, orientation = 'vertical' }: { p: number; ox?: number; oy?: number; orientation?: BarOrientation }) {
  const W = frameStroke(p);
  const w = cellStroke(p);
  const F = fiveStroke(p);
  const vert = orientation === 'vertical';
  const width = vert ? p : 10 * p;
  const height = vert ? 10 * p : p;
  const lines = [];
  for (let c = 1; c < 10; c++) {
    const five = c === 5;
    const pos = (vert ? oy : ox) + c * p;
    lines.push(
      vert ? (
        <line key={c} x1={r2(ox)} y1={r2(pos)} x2={r2(ox + p)} y2={r2(pos)} stroke={MATH.tenRim} strokeWidth={r2(five ? F : w)} data-five={five ? '' : undefined} />
      ) : (
        <line key={c} x1={r2(pos)} y1={r2(oy)} x2={r2(pos)} y2={r2(oy + p)} stroke={MATH.tenRim} strokeWidth={r2(five ? F : w)} data-five={five ? '' : undefined} />
      ),
    );
  }
  return (
    <g data-ten="" data-orientation={orientation}>
      <rect x={r2(ox)} y={r2(oy)} width={r2(width)} height={r2(height)} rx={r2(p * 0.16)} fill={MATH.ten} />
      {lines}
      <rect x={r2(ox)} y={r2(oy)} width={r2(width)} height={r2(height)} rx={r2(p * 0.16)} fill="none" stroke={MATH.tenRim} strokeWidth={r2(W)} />
    </g>
  );
}

/** One ten (a base-ten rod with its ten cells visible, grouped 5|5). */
export function TenBar({ orientation = 'horizontal', unit = DEFAULT_UNIT, title, speak, className }: TenBarProps) {
  const p = pitchOf(unit);
  const pad = framePad(p);
  const w = r2((orientation === 'vertical' ? p : 10 * p) + pad * 2);
  const h = r2((orientation === 'vertical' ? 10 * p : p) + pad * 2);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} {...svgA11y(title, speak)}>
      <TenBarShape p={p} ox={pad} oy={pad} orientation={orientation} />
    </svg>
  );
}
