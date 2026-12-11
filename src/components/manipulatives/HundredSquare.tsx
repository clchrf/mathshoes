import { MATH } from '../../design/palette';
import { DEFAULT_UNIT, cellStroke, fiveStroke, framePad, frameStroke, pitchOf, r2, svgA11y } from './geometry';

// HundredSquare — one "hundred": a coral 10×10 square (MATH.hundred,
// hundredRim outline 4.8:1). Construction (p = pitch): 10p × 10p, i.e. ten
// TenBars side by side with the same cells, so 1 : 10 : 100 is literally
// one cell : one bar : one square.
// Three line weights, light to heavy:
//   unit lines across the tens (hundredSoft on coral): subtle, still countable
//   ten lines between the bars (hundredRim, light): the ten tens are visible
//   the five lines through the middle (hundredRim, heavy): 5 tens | 5 tens,
//   and the 5|5 inside every ten — the same anchors as TenBar.
// `tens="vertical"` (default) matches the standing bars on PlaceValueMat.

export interface HundredSquareProps {
  /** direction of the ten-bars inside the square */
  tens?: 'vertical' | 'horizontal';
  /** unit diameter in CSS px; the cell is 9/7 of it (default 28) */
  unit?: number;
  title?: string;
  speak?: string;
  className?: string;
}

export function HundredSquareShape({ p, ox = 0, oy = 0, tens = 'vertical' }: { p: number; ox?: number; oy?: number; tens?: 'vertical' | 'horizontal' }) {
  const W = frameStroke(p);
  const w = cellStroke(p);
  const F = fiveStroke(p);
  const size = 10 * p;
  const unitLines = [];
  const tenLines = [];
  for (let i = 1; i < 10; i++) {
    const at = i * p;
    const five = i === 5;
    // lines that run ALONG the bars separate bar from bar (ten lines);
    // lines ACROSS the bars separate the units inside each bar
    const along = tens === 'vertical' ? { x1: ox + at, y1: oy, x2: ox + at, y2: oy + size } : { x1: ox, y1: oy + at, x2: ox + size, y2: oy + at };
    const across = tens === 'vertical' ? { x1: ox, y1: oy + at, x2: ox + size, y2: oy + at } : { x1: ox + at, y1: oy, x2: ox + at, y2: oy + size };
    const rnd = (l: { x1: number; y1: number; x2: number; y2: number }) => ({ x1: r2(l.x1), y1: r2(l.y1), x2: r2(l.x2), y2: r2(l.y2) });
    tenLines.push(<line key={`t${i}`} {...rnd(along)} stroke={MATH.hundredRim} strokeWidth={r2(five ? F : w)} data-five={five ? '' : undefined} />);
    if (five) tenLines.push(<line key={`f${i}`} {...rnd(across)} stroke={MATH.hundredRim} strokeWidth={r2(F)} data-five="" />);
    else unitLines.push(<line key={`u${i}`} {...rnd(across)} stroke={MATH.hundredSoft} strokeWidth={r2(w * 0.9)} />);
  }
  return (
    <g data-hundred="" data-tens={tens}>
      <rect x={r2(ox)} y={r2(oy)} width={r2(size)} height={r2(size)} rx={r2(p * 0.22)} fill={MATH.hundred} />
      {unitLines}
      {tenLines}
      <rect x={r2(ox)} y={r2(oy)} width={r2(size)} height={r2(size)} rx={r2(p * 0.22)} fill="none" stroke={MATH.hundredRim} strokeWidth={r2(W)} />
    </g>
  );
}

/** One hundred: ten tens, a hundred units, all visible. */
export function HundredSquare({ tens = 'vertical', unit = DEFAULT_UNIT, title, speak, className }: HundredSquareProps) {
  const p = pitchOf(unit);
  const pad = framePad(p);
  const s = r2(10 * p + pad * 2);
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`} className={className} {...svgA11y(title, speak)}>
      <HundredSquareShape p={p} ox={pad} oy={pad} tens={tens} />
    </svg>
  );
}
